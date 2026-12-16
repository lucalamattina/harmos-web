import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { TextDecoder, TextEncoder } from 'util';
import FileViewer from './FileViewer';
import { openPdf } from './openPdf';

jest.mock('../../api/api', () => ({ __esModule: true, default: { get: jest.fn() } }));
jest.mock('./openPdf', () => ({ openPdf: jest.fn() }));

const URL = 'https://files.example.com/view';
const DOWNLOAD_URL = 'https://files.example.com/download';

const fileNamed = (filename) => ({ filename, url: URL, download_url: DOWNLOAD_URL });

const renderViewer = (props) =>
    render(<FileViewer show onHide={() => {}} fileData={null} isLoading={false} error={null} {...props} />);

const setTouchDevice = (isTouch) => {
    window.matchMedia = () => ({ matches: isTouch });
};

const respondWith = (bytes, ok = true) => {
    global.fetch = jest.fn().mockResolvedValue({
        ok,
        status: ok ? 200 : 404,
        arrayBuffer: () => Promise.resolve(new Uint8Array(bytes)),
    });
};

const pdfPage = (pageNumber, draw = () => Promise.resolve()) => ({
    pageNumber,
    getViewport: ({ scale }) => ({ width: 600 * scale, height: 800 * scale }),
    render: jest.fn(() => ({ promise: draw(), cancel: jest.fn() })),
});

const openPdfWith = (loadPages) => {
    const close = jest.fn();
    openPdf.mockResolvedValue({ loadPages, close });
    return close;
};

// jsdom has no layout: every element is 300px wide, and near the screen unless told otherwise.
let nearScreen;
class FakeResizeObserver {
    constructor(callback) { this.callback = callback; }
    observe() { this.callback([{ contentRect: { width: 300 } }]); }
    disconnect() {}
}
class FakeIntersectionObserver {
    constructor(callback) { this.callback = callback; }
    observe() { this.callback([{ isIntersecting: nearScreen }]); }
    disconnect() {}
}

const originals = { matchMedia: window.matchMedia, fetch: global.fetch, TextDecoder: global.TextDecoder };
const { ResizeObserver, IntersectionObserver } = window;

beforeEach(() => {
    setTouchDevice(false);
    global.TextDecoder = TextDecoder;
    nearScreen = true;
    window.ResizeObserver = FakeResizeObserver;
    window.IntersectionObserver = FakeIntersectionObserver;
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({});
    openPdfWith(() => Promise.resolve([pdfPage(1)]));
    respondWith(new TextEncoder().encode('Evolución del paciente'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
    window.matchMedia = originals.matchMedia;
    global.fetch = originals.fetch;
    global.TextDecoder = originals.TextDecoder;
    Object.assign(window, { ResizeObserver, IntersectionObserver });
    jest.restoreAllMocks();
});

const downloadButtons = () => screen.getAllByRole('button', { name: /descargar/i });

describe('a single download button', () => {
    const files = ['a.pdf', 'a.doc', 'a.docx', 'a.xls', 'a.xlsx', 'a.ppt', 'a.pptx', 'a.png', 'a.jpg', 'a.jpeg', 'a.txt', 'a.zip', 'noextension'];

    test.each(files.flatMap((name) => [[name, 'computer', false], [name, 'touch device', true]]))(
        '%s on a %s',
        async (filename, _, isTouch) => {
            setTouchDevice(isTouch);
            renderViewer({ fileData: fileNamed(filename) });
            if (filename === 'a.txt') await screen.findByText('Evolución del paciente');
            if (filename === 'a.pdf' && isTouch) await screen.findByRole('img', { name: 'Página 1 de 1' });

            expect(downloadButtons()).toHaveLength(1);
        }
    );

    test('an image that fails to load', () => {
        renderViewer({ fileData: fileNamed('a.png') });
        fireEvent.error(screen.getByRole('img', { name: 'a.png' }));

        expect(screen.getByText('No se pudo cargar la imagen')).toBeInTheDocument();
        expect(downloadButtons()).toHaveLength(1);
    });

    test('a load error that still has a file', () => {
        renderViewer({ fileData: fileNamed('a.pdf'), error: 'El archivo no existe' });

        expect(downloadButtons()).toHaveLength(1);
    });

    test('there is none without a file to download', () => {
        renderViewer({ error: 'El archivo no existe' });

        expect(screen.queryByRole('button', { name: /descargar/i })).not.toBeInTheDocument();
    });
});

describe('preview by file type', () => {
    test('a PDF is embedded without the toolbar of the browser', () => {
        renderViewer({ fileData: fileNamed('Informe.PDF') });

        expect(screen.getByTitle('Visualizador de Informe.PDF')).toHaveAttribute('src', `${URL}#toolbar=0&navpanes=0`);
    });

    test.each(['a.doc', 'a.docx', 'a.xls', 'a.xlsx', 'a.ppt', 'a.pptx'])('%s uses the Office viewer', (filename) => {
        renderViewer({ fileData: fileNamed(filename) });

        expect(screen.getByTitle(`Visualizador de ${filename}`)).toHaveAttribute(
            'src',
            `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(URL)}`
        );
    });

    test('the spinner goes away when the document loads', () => {
        renderViewer({ fileData: fileNamed('a.docx') });
        expect(screen.getByText('Cargando documento...')).toBeInTheDocument();

        fireEvent.load(screen.getByTitle('Visualizador de a.docx'));

        expect(screen.queryByText('Cargando documento...')).not.toBeInTheDocument();
    });

    test.each(['a.png', 'a.jpg', 'a.jpeg'])('%s is shown as an image', (filename) => {
        renderViewer({ fileData: fileNamed(filename) });

        expect(screen.getByRole('img', { name: filename })).toHaveAttribute('src', URL);
    });

    test('a text file shows its content', async () => {
        renderViewer({ fileData: fileNamed('a.txt') });

        expect(await screen.findByText('Evolución del paciente')).toBeInTheDocument();
        expect(global.fetch).toHaveBeenCalledWith(URL);
    });

    test('a text file that is not UTF-8 keeps its accents', async () => {
        respondWith([0x53, 0x65, 0x73, 0x69, 0xf3, 0x6e]);
        renderViewer({ fileData: fileNamed('a.txt') });

        expect(await screen.findByText('Sesión')).toBeInTheDocument();
    });

    test('a text file that cannot be read says so', async () => {
        respondWith([], false);
        renderViewer({ fileData: fileNamed('a.txt') });

        expect(await screen.findByText('No se pudo cargar el archivo')).toBeInTheDocument();
    });

    test.each(['a.zip', 'noextension'])('%s explains that there is no preview', (filename) => {
        renderViewer({ fileData: fileNamed(filename) });

        expect(screen.getByText('Vista previa no disponible')).toBeInTheDocument();
    });
});

describe('a PDF on touch devices', () => {
    beforeEach(() => setTouchDevice(true));

    test('shows every page inside the viewer', async () => {
        const pages = [pdfPage(1), pdfPage(2), pdfPage(3)];
        openPdfWith(() => Promise.resolve(pages));
        renderViewer({ fileData: fileNamed('a.pdf') });
        expect(screen.getByText('Cargando documento...')).toBeInTheDocument();

        expect(await screen.findByRole('img', { name: 'Página 1 de 3' })).toBeInTheDocument();
        expect(screen.getByRole('img', { name: 'Página 3 de 3' })).toBeInTheDocument();
        expect(openPdf).toHaveBeenCalledWith(URL);
        await waitFor(() => pages.forEach((page) => expect(page.render).toHaveBeenCalledTimes(1)));
        expect(screen.queryByText('Cargando documento...')).not.toBeInTheDocument();
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });

    test('fits the page to the width of the viewer', async () => {
        const page = pdfPage(1);
        openPdfWith(() => Promise.resolve([page]));
        renderViewer({ fileData: fileNamed('a.pdf') });
        await waitFor(() => expect(page.render).toHaveBeenCalledTimes(1));

        expect(page.render.mock.calls[0][0].viewport).toEqual({ width: 300, height: 400 });
    });

    test('does not draw the pages far from the screen', async () => {
        nearScreen = false;
        const page = pdfPage(1);
        openPdfWith(() => Promise.resolve([page]));
        renderViewer({ fileData: fileNamed('a.pdf') });
        await waitFor(() => expect(screen.queryByText('Cargando documento...')).not.toBeInTheDocument());

        expect(page.render).not.toHaveBeenCalled();
    });

    test.each([
        ['cannot be loaded', () => Promise.reject(new Error('HTTP 404'))],
        ['has a page that cannot be drawn', () => Promise.resolve([pdfPage(1, () => Promise.reject(new Error('bad page')))])],
    ])('says so when it %s, and can still be downloaded', async (_, loadPages) => {
        openPdfWith(loadPages);
        renderViewer({ fileData: fileNamed('a.pdf') });

        expect(await screen.findByText('No se pudo mostrar el PDF')).toBeInTheDocument();
        expect(downloadButtons()).toHaveLength(1);
    });

    test('is closed with the viewer', async () => {
        const close = openPdfWith(() => Promise.resolve([pdfPage(1)]));
        const { unmount } = renderViewer({ fileData: fileNamed('a.pdf') });
        await screen.findByRole('img', { name: 'Página 1 de 1' });

        unmount();
        expect(close).toHaveBeenCalledTimes(1);
    });
});

describe('download', () => {
    test('uses the handler of the screen when there is one', () => {
        const onDownload = jest.fn();
        renderViewer({ fileData: fileNamed('a.pdf'), onDownload });

        fireEvent.click(downloadButtons()[0]);
        expect(onDownload).toHaveBeenCalledTimes(1);
    });

    test('otherwise follows the download link', () => {
        let href;
        jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click() { href = this.href; });
        renderViewer({ fileData: fileNamed('a.pdf') });

        fireEvent.click(downloadButtons()[0]);
        expect(href).toBe(DOWNLOAD_URL);
    });
});

describe('error', () => {
    test('shows the message of a parsed API error instead of crashing', () => {
        // parseApiError returns { fieldErrors, message, status }; rendering it raw used to
        // throw "Objects are not valid as a React child" and take down the whole page.
        renderViewer({ error: { fieldErrors: {}, message: 'No tenés acceso a este informe', status: 403 } });

        expect(screen.getByText('No tenés acceso a este informe')).toBeInTheDocument();
    });

    test('still shows a plain string error', () => {
        renderViewer({ error: 'El archivo no existe' });

        expect(screen.getByText('El archivo no existe')).toBeInTheDocument();
    });
});

test('the close button has a name', () => {
    const onHide = jest.fn();
    renderViewer({ onHide, error: 'El archivo no existe' });

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(onHide).toHaveBeenCalledTimes(1);
});
