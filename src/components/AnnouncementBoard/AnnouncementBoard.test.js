import React from 'react';
import { act, render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AnnouncementBoard from './AnnouncementBoard';
import { AuthContext } from '../../context/AuthContext';
import { ConfirmProvider } from '../../context/ConfirmContext';
import api from '../../api/api';
import { triggerDownload } from '../../utils/reportFiles';

jest.mock('../../api/api', () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));
jest.mock('../../utils/reportFiles', () => ({
    ...jest.requireActual('../../utils/reportFiles'),
    triggerDownload: jest.fn(),
}));

const psychology = { id: 10, name: 'Psicología' };
const speech = { id: 11, name: 'Fonoaudiología' };
const kinesiology = { id: 12, name: 'Kinesiología' };
const file = (n) => ({ url: `https://files/f${n}.pdf`, download_url: `https://files/f${n}.pdf?dl`, filename: `doc${n}.pdf` });
const meeting = {
    id: 1, title: 'Reunión de equipo', content: 'Nos vemos el jueves en la sede.', date: '2026-12-10T18:00:00',
    createdByUserId: 1, createdByName: 'Ana Paz', specialties: [psychology, speech],
    images: ['https://img/a.png', 'https://img/b.png'], files: [file(1), file(2)],
};
const notice = {
    id: 2, title: 'T'.repeat(60), content: 'c'.repeat(200), date: '2026-12-09T18:00:00',
    createdByUserId: 2, createdByName: 'Luis Vega', specialties: [], images: [], files: [],
};
const detailed = {
    images: [{ url: 'https://img/a-full.png' }, { url: 'https://img/b-full.png' }],
    files: [
        { ...file(1), direct_url: 'https://files/f1-direct.pdf', document_type: 'pdf' },
        { ...file(2), document_type: 'pdf' },
    ],
    total: 4,
};

let list;
let totalPages;
let specialties;

const token = (sub) => `x.${btoa(JSON.stringify({ sub }))}.x`;
const listRequests = () => api.get.mock.calls.map(([url]) => url).filter((url) => url.startsWith('/api/announcements?'));
const fileRequests = () => api.get.mock.calls.filter(([url]) => /\/files$/.test(url));

const renderBoard = async ({ isAdmin = true, userId = 1 } = {}) => {
    render(
        <AuthContext.Provider value={{ isAdmin, isAuthenticated: true, currentUser: { id: userId } }}>
            <ConfirmProvider>
                <AnnouncementBoard />
            </ConfirmProvider>
        </AuthContext.Provider>
    );
    await screen.findAllByText('Autor: Ana Paz');
};

const dialog = () => screen.findByRole('dialog');
const dialogClosed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
const openNew = async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Nuevo anuncio' }));
    const form = await dialog();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith('/api/specialties'));
    return form;
};
const openEdit = async (index = 0) => {
    fireEvent.click(screen.getAllByTitle('Editar')[index]);
    return dialog();
};
const title = (form) => within(form).getByPlaceholderText('Título del anuncio');
const content = (form) => within(form).getByPlaceholderText('Escribí el contenido del anuncio...');
const type = (input, value) => fireEvent.change(input, { target: { value } });
const chosenSpecialties = (form) => within(form).getByText(/.*/, { selector: '.selected-specialties' });
const highlightedSpecialties = (form) =>
    within(form).queryAllByText(/.*/, { selector: '.specialty-item.selected' }).map(({ textContent }) => textContent);
const fill = (form) => {
    type(title(form), 'Anuncio nuevo');
    type(content(form), 'Contenido suficientemente largo');
};
const save = (form) => fireEvent.click(within(form).getByRole('button', { name: 'Guardar' }));
// eslint-disable-next-line testing-library/no-node-access
const fileInputs = (form) => form.querySelectorAll('input[type="file"]');
const pick = (input, files) => fireEvent.change(input, { target: { files } });
const png = new File(['x'], 'foto.png', { type: 'image/png' });
const pdf = new File(['x'], 'nota.pdf', { type: 'application/pdf' });
const exe = new File(['x'], 'virus.exe', { type: 'application/x-msdownload' });
const chooseSpecialty = async (form, name) => {
    if (!within(form).queryByPlaceholderText('Buscar especialidad...')) {
        fireEvent.click(within(form).getByText('▼'));
    }
    fireEvent.click(await within(form).findByText(name, { selector: '.specialty-item' }));
};

beforeEach(() => {
    jest.clearAllMocks();
    localStorage.setItem('token', token('1'));
    list = [meeting, notice];
    totalPages = 1;
    specialties = [psychology, speech];
    jest.spyOn(console, 'error').mockImplementation(() => {});
    api.get.mockImplementation(async (url) => {
        if (url.startsWith('/api/announcements?')) return { data: { content: list, totalPages } };
        if (url === '/api/specialties') return { data: specialties };
        if (url === '/api/announcements/1/files') return { data: detailed };
        throw new Error(`unexpected ${url}`);
    });
    api.post.mockResolvedValue({ data: { id: 30 } });
    api.put.mockResolvedValue({ data: {} });
    api.delete.mockResolvedValue({});
});

afterEach(() => {
    console.error.mockRestore();
    localStorage.clear();
});

describe('AnnouncementBoard – list', () => {
    test('shows each card with its author, specialties and cut texts', async () => {
        await renderBoard();
        expect(listRequests()).toEqual(['/api/announcements?page=0&size=10']);
        expect(screen.getByText('Especialidades: Psicología, Fonoaudiología')).toBeInTheDocument();
        expect(screen.getByText('Especialidades: Todas las especialidades')).toBeInTheDocument();
        expect(await screen.findByText('Autor: Luis Vega')).toBeInTheDocument();
        expect(screen.getByText(`${'T'.repeat(50)}...`)).toBeInTheDocument();
        expect(screen.getByText(`${'c'.repeat(150)}...`)).toBeInTheDocument();
        expect(screen.getByText('2 imágenes')).toBeInTheDocument();
        expect(screen.getByText('2 archivos adjuntos')).toBeInTheDocument();
    });

    test('a failed load shows the error and "Reintentar" brings the board back', async () => {
        const working = api.get.getMockImplementation();
        api.get.mockRejectedValue(new Error('boom'));
        render(
            <AuthContext.Provider value={{ isAdmin: true, currentUser: { id: 1 } }}>
                <ConfirmProvider><AnnouncementBoard /></ConfirmProvider>
            </AuthContext.Provider>
        );
        expect(await screen.findByText('Error al cargar los anuncios')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Nuevo anuncio' })).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
        expect(screen.getByRole('button', { name: 'Reintentando...' })).toBeDisabled();
        expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeEnabled();

        api.get.mockImplementation(working);
        fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
        expect(await screen.findByText('Reunión de equipo')).toBeInTheDocument();
        expect(screen.queryByText('Error al cargar los anuncios')).not.toBeInTheDocument();
        await screen.findByText('Autor: Ana Paz');
    });

    test('a page that fails to load can be retried', async () => {
        totalPages = 3;
        await renderBoard();
        const working = api.get.getMockImplementation();
        api.get.mockImplementation((url) => (url.includes('page=1') ? Promise.reject(new Error('boom')) : working(url)));
        fireEvent.click(screen.getByRole('button', { name: 'Página 2' }));
        expect(await screen.findByText('Error al cargar los anuncios')).toBeInTheDocument();
        expect(screen.queryByRole('navigation', { name: 'Paginado' })).not.toBeInTheDocument();

        api.get.mockImplementation(working);
        fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
        expect(await screen.findByRole('button', { name: 'Página 2', current: 'page' })).toBeInTheDocument();
        expect(listRequests().at(-1)).toBe('/api/announcements?page=1&size=10');
        await screen.findByText('Autor: Ana Paz');
    });

    test('a late response of an earlier page does not replace the latest one', async () => {
        totalPages = 3;
        await renderBoard();
        const working = api.get.getMockImplementation();
        let answerSecondPage;
        api.get.mockImplementation((url) => {
            if (url.includes('page=1')) return new Promise((resolve) => { answerSecondPage = resolve; });
            if (url.includes('page=2')) return Promise.resolve({ data: { content: [{ ...meeting, id: 3, title: 'Tercera página' }], totalPages } });
            return working(url);
        });
        fireEvent.click(screen.getByRole('button', { name: 'Página 2' }));
        fireEvent.click(screen.getByRole('button', { name: 'Página 3' }));
        expect(await screen.findByText('Tercera página')).toBeInTheDocument();
        await act(async () => answerSecondPage({ data: { content: [{ ...meeting, id: 4, title: 'Segunda página' }], totalPages } }));
        expect(screen.getByText('Tercera página')).toBeInTheDocument();
        expect(screen.queryByText('Segunda página')).not.toBeInTheDocument();
    });

    test('changes page', async () => {
        totalPages = 3;
        await renderBoard();
        fireEvent.click(screen.getByRole('button', { name: 'Página 2' }));
        await waitFor(() => expect(listRequests()).toEqual(['/api/announcements?page=0&size=10', '/api/announcements?page=1&size=10']));
        expect(await screen.findByRole('button', { name: 'Página 2', current: 'page' })).toBeInTheDocument();
    });

    test('a therapist can only change their own announcements', async () => {
        await renderBoard({ isAdmin: false, userId: 1 });
        expect(screen.queryByRole('button', { name: 'Nuevo anuncio' })).not.toBeInTheDocument();
        expect(screen.getAllByTitle('Editar')).toHaveLength(1);
        expect(screen.getAllByTitle('Eliminar')).toHaveLength(1);
    });

    describe('on a phone', () => {
        const { matchMedia } = window;
        beforeEach(() => {
            window.matchMedia = (query) => ({ matches: query === '(max-width: 768px)', addEventListener: () => {}, removeEventListener: () => {} });
        });
        afterEach(() => { window.matchMedia = matchMedia; });

        const openMenu = () => userEvent.click(screen.getByRole('button', { name: 'Más acciones para Reunión de equipo' }));

        test('edit and delete are in a menu that does not open the announcement', async () => {
            await renderBoard();
            expect(screen.queryByTitle('Editar')).not.toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();

            openMenu();
            expect(await screen.findByRole('button', { name: 'Eliminar' })).toBeInTheDocument();
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

            userEvent.click(screen.getByRole('button', { name: 'Editar' }));
            expect(within(await dialog()).getByText('Editar anuncio')).toBeInTheDocument();
        });

        test('delete asks for confirmation first', async () => {
            await renderBoard();
            openMenu();
            userEvent.click(await screen.findByRole('button', { name: 'Eliminar' }));
            expect(await dialog()).toBeInTheDocument();
            expect(api.delete).not.toHaveBeenCalled();
        });

        test('a therapist has no menu on announcements by others', async () => {
            await renderBoard({ isAdmin: false, userId: 1 });
            expect(screen.getAllByRole('button', { name: /Más acciones/ })).toHaveLength(1);
        });
    });

    test('an admin can change every announcement', async () => {
        await renderBoard();
        expect(screen.getAllByTitle('Editar')).toHaveLength(2);
    });

    test('shows at most 6 images and 3 files, skips empty ones and cuts long names', async () => {
        list = [{
            ...meeting,
            images: ['', ' ', { url: '' }, ...Array.from({ length: 8 }, (_, i) => `https://img/${i}.png`)],
            files: ['', 'https://files/viejo.pdf', { filename: 'un-nombre-larguisimo.pdf' }, file(3), file(4), file(5)],
        }];
        await renderBoard();
        expect(screen.getByText('8 imágenes')).toBeInTheDocument();
        expect(screen.getAllByTitle('Click para ver imagen completa')).toHaveLength(6);
        expect(screen.getByText('+2')).toBeInTheDocument();
        expect(screen.getByText('5 archivos adjuntos')).toBeInTheDocument();
        expect(screen.getAllByTitle('Ver archivo')).toHaveLength(3);
        expect(screen.getByText('viejo.pdf')).toBeInTheDocument();
        expect(screen.getByText('un-nombre-largu...')).toBeInTheDocument();
        expect(screen.getByText('+2 más')).toBeInTheDocument();
    });

    test('one image and one file use the singular', async () => {
        list = [{ ...meeting, images: ['https://img/a.png'], files: [file(1)] }];
        await renderBoard();
        expect(screen.getByText('1 imagen')).toBeInTheDocument();
        expect(screen.getByText('1 archivo adjunto')).toBeInTheDocument();
    });
});

describe('AnnouncementBoard – images and files', () => {
    const shownImage = (container, n) => within(container).getByAltText(`Imagen ${n}`);

    test.each([
        ['card', async () => ({ scope: document.body, view: 'Ver archivo' })],
        ['detail', async () => {
            fireEvent.click(screen.getByText('Reunión de equipo'));
            return { scope: await dialog(), view: 'Ver documento' };
        }],
    ])('from the %s: opens an image, goes around with buttons and keys, and closes', async (_, openScope) => {
        await renderBoard();
        const { scope } = await openScope();
        const dialogsBefore = screen.queryAllByRole('dialog').length;
        fireEvent.click(within(scope).getAllByTitle('Click para ver imagen completa')[1]);
        await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(dialogsBefore + 1));
        const viewer = screen.getAllByRole('dialog').at(-1);
        expect(api.get).toHaveBeenCalledWith('/api/announcements/1/files');
        // The first image comes from the list; the detailed one is used from the next step on.
        expect(shownImage(viewer, 2)).toHaveAttribute('src', 'https://img/b.png');
        expect(within(viewer).getByText('2 de 2')).toBeInTheDocument();

        const [close, previous, next] = within(viewer).getAllByRole('button');
        fireEvent.click(next);
        expect(shownImage(viewer, 1)).toHaveAttribute('src', 'https://img/a-full.png');
        fireEvent.click(previous);
        expect(shownImage(viewer, 2)).toHaveAttribute('src', 'https://img/b-full.png');
        fireEvent.keyDown(document, { key: 'ArrowLeft' });
        expect(within(viewer).getByText('1 de 2')).toBeInTheDocument();
        fireEvent.keyDown(document, { key: 'ArrowRight' });
        expect(within(viewer).getByText('2 de 2')).toBeInTheDocument();
        fireEvent.click(close);
        await waitFor(() => expect(screen.queryAllByRole('dialog')).toHaveLength(dialogsBefore));
    });

    test('a single image has no arrows or counter', async () => {
        list = [{ ...meeting, images: ['https://img/a.png'] }];
        api.get.mockImplementation(((previous) => async (url) => (
            /files$/.test(url) ? Promise.reject(new Error('boom')) : previous(url)
        ))(api.get.getMockImplementation()));
        await renderBoard();
        fireEvent.click(screen.getByTitle('Click para ver imagen completa'));
        const viewer = await dialog();
        expect(shownImage(viewer, 1)).toHaveAttribute('src', 'https://img/a.png');
        expect(within(viewer).getAllByRole('button')).toHaveLength(1);
        expect(within(viewer).queryByText(/ de /)).not.toBeInTheDocument();
    });

    test('clicking an image or a file does not open the detail', async () => {
        await renderBoard();
        fireEvent.click(screen.getAllByTitle('Descargar archivo')[0]);
        await waitFor(() => expect(triggerDownload).toHaveBeenCalledTimes(1));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    const scopes = [
        ['card', 'Ver archivo', async () => document.body],
        ['detail', 'Ver documento', async () => {
            fireEvent.click(screen.getByText('Reunión de equipo'));
            return dialog();
        }],
    ];

    test.each(scopes)('from the %s: downloads with the signed link', async (_, __, openScope) => {
        await renderBoard();
        const scope = await openScope();
        fireEvent.click(within(scope).getAllByTitle('Descargar archivo')[1]);
        await waitFor(() => expect(triggerDownload).toHaveBeenCalledWith('https://files/f2.pdf?dl', 'doc2.pdf'));
        expect(fileRequests()).toHaveLength(1);
    });

    test.each(scopes)('from the %s: previews a file', async (_, viewTitle, openScope) => {
        await renderBoard();
        const scope = await openScope();
        fireEvent.click(within(scope).getAllByTitle(viewTitle)[1]);
        await waitFor(() => expect(within(screen.getAllByRole('dialog').at(-1)).getAllByText(/doc2\.pdf/).length).toBeGreaterThan(0));
        expect(fileRequests()).toHaveLength(1);
    });

    test.each([
        ['the request fails', () => Promise.reject(new Error('boom')), 'Error al cargar el archivo'],
        ['the file is gone', async () => ({ data: { images: [], files: [] } }), 'Archivo no encontrado'],
    ])('the viewer explains when %s', async (_, respond, message) => {
        const previous = api.get.getMockImplementation();
        api.get.mockImplementation((url) => (/files$/.test(url) ? respond() : previous(url)));
        await renderBoard();
        fireEvent.click(screen.getAllByTitle('Ver archivo')[0]);
        expect(await screen.findByText(message, { selector: 'p' })).toBeInTheDocument();
    });

    const failFiles = () => {
        const previous = api.get.getMockImplementation();
        api.get.mockImplementation((url) => (/files$/.test(url) ? Promise.reject(new Error('boom')) : previous(url)));
        return () => api.get.mockImplementation(previous);
    };

    test('if the detailed images fail, the viewer keeps working with the listed ones', async () => {
        failFiles();
        await renderBoard();
        fireEvent.click(screen.getAllByTitle('Click para ver imagen completa')[1]);
        const viewer = await dialog();
        expect(shownImage(viewer, 2)).toHaveAttribute('src', 'https://img/b.png');
        expect(within(viewer).getByText('2 de 2')).toBeInTheDocument();

        fireEvent.keyDown(document, { key: 'ArrowRight' });
        expect(shownImage(viewer, 1)).toHaveAttribute('src', 'https://img/a.png');

        fireEvent.click(within(viewer).getAllByRole('button')[0]);
        await dialogClosed();
        fireEvent.click(screen.getAllByTitle('Click para ver imagen completa')[0]);
        expect(shownImage(await dialog(), 1)).toHaveAttribute('src', 'https://img/a.png');
    });

    test('a second image opens with its detailed version', async () => {
        await renderBoard();
        fireEvent.click(screen.getAllByTitle('Click para ver imagen completa')[0]);
        fireEvent.click(within(await dialog()).getAllByRole('button')[0]);
        await dialogClosed();
        fireEvent.click(screen.getAllByTitle('Click para ver imagen completa')[1]);
        expect(shownImage(await dialog(), 2)).toHaveAttribute('src', 'https://img/b-full.png');
    });

    test('a viewer error is gone when another file is opened', async () => {
        const restore = failFiles();
        await renderBoard();
        fireEvent.click(screen.getAllByTitle('Ver archivo')[0]);
        await screen.findByText('Error al cargar el archivo', { selector: 'p' });
        fireEvent.keyDown(await dialog(), { key: 'Escape', code: 'Escape', keyCode: 27 });
        await dialogClosed();
        restore();
        fireEvent.click(screen.getAllByTitle('Ver archivo')[1]);
        const viewer = await dialog();
        await waitFor(() => expect(within(viewer).getAllByText(/doc2\.pdf/).length).toBeGreaterThan(0));
        expect(within(viewer).queryByText('Error al cargar el archivo', { selector: 'p' })).not.toBeInTheDocument();
    });

    test('a file without a signed link is not downloaded', async () => {
        const previous = api.get.getMockImplementation();
        api.get.mockImplementation(async (url) => (
            /files$/.test(url) ? { data: { files: [{ url: 'https://files/f1.pdf' }, file(2)] } } : previous(url)
        ));
        await renderBoard();
        fireEvent.click(screen.getAllByTitle('Descargar archivo')[0]);
        fireEvent.click(screen.getAllByTitle('Descargar archivo')[1]);
        await waitFor(() => expect(triggerDownload).toHaveBeenCalled());
        expect(triggerDownload.mock.calls).toEqual([['https://files/f2.pdf?dl', 'doc2.pdf']]);
    });

    test('downloading a file without a signed link says it was not found', async () => {
        const previous = api.get.getMockImplementation();
        api.get.mockImplementation(async (url) => (
            /files$/.test(url) ? { data: { files: [{ url: 'https://files/f1.pdf' }] } } : previous(url)
        ));
        await renderBoard();
        fireEvent.click(screen.getAllByTitle('Descargar archivo')[0]);
        expect(await screen.findByText('No se encontró el archivo para descargar.')).toBeInTheDocument();
        expect(triggerDownload).not.toHaveBeenCalled();
    });

    const DOWNLOAD_FAILED = 'No se pudo descargar el archivo. Probá de nuevo.';

    test.each(scopes)('from the %s: a failed download shows an error that goes away on a retry', async (_, __, openScope) => {
        const restore = failFiles();
        await renderBoard();
        const scope = await openScope();
        fireEvent.click(within(scope).getAllByTitle('Descargar archivo')[0]);
        expect(await within(scope).findByText(DOWNLOAD_FAILED)).toBeInTheDocument();
        expect(triggerDownload).not.toHaveBeenCalled();

        restore();
        fireEvent.click(within(scope).getAllByTitle('Descargar archivo')[0]);
        await waitFor(() => expect(triggerDownload).toHaveBeenCalledTimes(1));
        expect(screen.queryByText(DOWNLOAD_FAILED)).not.toBeInTheDocument();
    });

    test('closing the download error of a card does not open the detail', async () => {
        failFiles();
        await renderBoard();
        fireEvent.click(screen.getAllByTitle('Descargar archivo')[0]);
        await screen.findByText(DOWNLOAD_FAILED);
        fireEvent.click(screen.getByRole('button', { name: 'Cerrar aviso' }));
        await waitFor(() => expect(screen.queryByText(DOWNLOAD_FAILED)).not.toBeInTheDocument());
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    test('the detail opens again without an old download error', async () => {
        failFiles();
        await renderBoard();
        fireEvent.click(screen.getByText('Reunión de equipo'));
        const detail = await dialog();
        fireEvent.click(within(detail).getAllByTitle('Descargar archivo')[0]);
        await within(detail).findByText(DOWNLOAD_FAILED);
        fireEvent.click(within(detail).getByRole('button', { name: 'Cerrar' }));
        await dialogClosed();
        fireEvent.click(screen.getByText('Reunión de equipo'));
        expect(within(await dialog()).queryByText(DOWNLOAD_FAILED)).not.toBeInTheDocument();
    });
});

describe('AnnouncementBoard – detail', () => {
    test('shows the full text, author and attachments', async () => {
        await renderBoard();
        fireEvent.click(screen.getByText('Reunión de equipo'));
        const detail = await dialog();
        expect(within(detail).getByText('Imágenes (2)')).toBeInTheDocument();
        expect(within(detail).getByText('Archivos adjuntos')).toBeInTheDocument();
        expect(within(detail).getByText('doc1.pdf')).toBeInTheDocument();
        expect(within(detail).getByText('Ana Paz')).toBeInTheDocument();
        expect(within(detail).getByText('Psicología, Fonoaudiología')).toBeInTheDocument();
        expect(within(detail).getByText(/10 de diciembre de 2026/)).toBeInTheDocument();
        fireEvent.click(within(detail).getByRole('button', { name: 'Cerrar' }));
        await dialogClosed();
    });

    test('the image count includes the empty ones', async () => {
        list = [{ ...meeting, images: ['https://img/a.png', ''] }];
        await renderBoard();
        fireEvent.click(screen.getByText('Reunión de equipo'));
        const detail = await dialog();
        expect(within(detail).getByText('Imágenes (2)')).toBeInTheDocument();
        expect(within(detail).getAllByAltText(/^Imagen/)).toHaveLength(1);
    });

    test('without attachments shows only the text, not cut', async () => {
        await renderBoard();
        fireEvent.click(screen.getByText(`${'T'.repeat(50)}...`));
        const detail = await dialog();
        expect(within(detail).getByText('T'.repeat(60))).toBeInTheDocument();
        expect(within(detail).getByText('c'.repeat(200))).toBeInTheDocument();
        expect(within(detail).queryByText(/Imágenes/)).not.toBeInTheDocument();
        expect(within(detail).queryByText('Archivos adjuntos')).not.toBeInTheDocument();
    });
});

describe('AnnouncementBoard – form', () => {
    test('creates an announcement with specialties and attachments', async () => {
        await renderBoard();
        const form = await openNew();
        expect(within(form).getByText('Nuevo anuncio')).toBeInTheDocument();
        fill(form);
        await chooseSpecialty(form, 'Fonoaudiología');
        expect(within(form).getByText('Fonoaudiología', { selector: '.selected-specialties' })).toBeInTheDocument();
        pick(fileInputs(form)[0], [png, png]);
        pick(fileInputs(form)[1], [pdf]);
        expect(within(form).getByText('2 imágenes seleccionadas')).toBeInTheDocument();
        expect(within(form).getByText('1 archivo seleccionado')).toBeInTheDocument();
        save(form);

        await waitFor(() => expect(api.post).toHaveBeenCalledTimes(2));
        expect(api.post).toHaveBeenNthCalledWith(1, '/api/announcements', {
            title: 'Anuncio nuevo', content: 'Contenido suficientemente largo', specialties: ['Fonoaudiología'],
        });
        const [url, body, config] = api.post.mock.calls[1];
        expect(url).toBe('/api/announcements/30/files');
        expect(body.getAll('images')).toHaveLength(2);
        expect(body.getAll('files').map(({ name }) => name)).toEqual(['nota.pdf']);
        expect(config).toEqual({ headers: { 'Content-Type': undefined } });
        await dialogClosed();
        expect(listRequests()).toHaveLength(2);

        const next = await openNew();
        expect(title(next)).toHaveValue('');
        expect(within(next).queryByText(/seleccionad/)).not.toBeInTheDocument();
    });

    test('without attachments it does not upload, and specialties are optional', async () => {
        await renderBoard();
        const form = await openNew();
        fill(form);
        save(form);
        await waitFor(() => expect(api.post).toHaveBeenCalledWith('/api/announcements', expect.objectContaining({ specialties: [] })));
        await dialogClosed();
        expect(api.post).toHaveBeenCalledTimes(1);
    });

    test('searches, adds and removes specialties', async () => {
        await renderBoard();
        const form = await openNew();
        const chosen = () => chosenSpecialties(form);
        expect(chosen()).toHaveTextContent('Todas las especialidades');
        await chooseSpecialty(form, 'Psicología');
        await chooseSpecialty(form, 'Fonoaudiología');
        expect(chosen()).toHaveTextContent('Psicología, Fonoaudiología');
        await chooseSpecialty(form, 'Psicología');
        expect(chosen()).toHaveTextContent(/^Fonoaudiología$/);
        type(within(form).getByPlaceholderText('Buscar especialidad...'), 'PSICOLOGIA');
        expect(within(form).getAllByText(/.*/, { selector: '.specialty-item' })).toHaveLength(1);
        fireEvent.click(within(form).getByText('▲'));
        expect(within(form).queryByPlaceholderText('Buscar especialidad...')).not.toBeInTheDocument();
    });

    test('highlights the chosen specialties, or "Todas" when there are none', async () => {
        await renderBoard();
        const form = await openNew();
        await chooseSpecialty(form, 'Psicología');
        expect(highlightedSpecialties(form)).toEqual(['Psicología']);
        await chooseSpecialty(form, 'Psicología');
        expect(highlightedSpecialties(form)).toEqual(['Todas las especialidades']);
    });

    test('picking a specialty while editing adds it to the current ones', async () => {
        list = [{ ...meeting, specialties: [psychology] }, notice];
        specialties = [psychology, speech, kinesiology];
        await renderBoard();
        const form = await openEdit();
        expect(chosenSpecialties(form)).toHaveTextContent(/^Psicología$/);
        await chooseSpecialty(form, 'Fonoaudiología');
        expect(highlightedSpecialties(form)).toEqual(['Psicología', 'Fonoaudiología']);
        save(form);
        await dialogClosed();
        expect(api.put).toHaveBeenCalledWith('/api/announcements/1', expect.objectContaining({ specialties: ['Psicología', 'Fonoaudiología'] }));
    });

    test('an edited announcement can go back to every specialty', async () => {
        list = [{ ...meeting, specialties: [psychology] }, notice];
        await renderBoard();
        const form = await openEdit();
        await chooseSpecialty(form, 'Todas las especialidades');
        expect(chosenSpecialties(form)).toHaveTextContent('Todas las especialidades');
        save(form);
        await dialogClosed();
        expect(api.put).toHaveBeenCalledWith('/api/announcements/1', expect.objectContaining({ specialties: [] }));
    });

    test('an announcement for every specialty opens as "Todas"', async () => {
        await renderBoard();
        const form = await openEdit();
        await waitFor(() => expect(chosenSpecialties(form)).toHaveTextContent('Todas las especialidades'));
        await chooseSpecialty(form, 'Psicología');
        expect(chosenSpecialties(form)).toHaveTextContent(/^Psicología$/);
    });

    test('keeps the specialties of an edited announcement when the list fails to load', async () => {
        const previous = api.get.getMockImplementation();
        api.get.mockImplementation((url) => (url === '/api/specialties' ? Promise.reject(new Error('boom')) : previous(url)));
        await renderBoard();
        const form = await openEdit();
        save(form);
        await dialogClosed();
        expect(api.put).toHaveBeenCalledWith('/api/announcements/1', expect.objectContaining({ specialties: ['Psicología', 'Fonoaudiología'] }));
    });

    test('Enter in the title saves', async () => {
        await renderBoard();
        const form = await openNew();
        fill(form);
        userEvent.type(title(form), '{enter}');
        await dialogClosed();
        expect(api.post).toHaveBeenCalledWith('/api/announcements', expect.objectContaining({ title: 'Anuncio nuevo' }));
    });

    test('Enter in the specialty search does not save', async () => {
        await renderBoard();
        const form = await openNew();
        fill(form);
        await chooseSpecialty(form, 'Psicología');
        userEvent.type(within(form).getByPlaceholderText('Buscar especialidad...'), 'fono{enter}');
        expect(within(form).getByRole('button', { name: 'Guardar' })).toBeEnabled();
        expect(api.post).not.toHaveBeenCalled();
    });

    test('edits an announcement, keeping its specialties', async () => {
        list = [{ ...meeting, specialties: [psychology] }, notice];
        await renderBoard();
        const form = await openEdit();
        expect(within(form).getByText('Editar anuncio')).toBeInTheDocument();
        expect(title(form)).toHaveValue('Reunión de equipo');
        type(title(form), 'Reunión cambiada');
        save(form);
        await waitFor(() => expect(api.put).toHaveBeenCalledWith('/api/announcements/1', {
            title: 'Reunión cambiada', content: meeting.content, specialties: ['Psicología'],
        }));
        expect(api.post).not.toHaveBeenCalled();
        await dialogClosed();
        expect(within(await openNew()).getByText('Nuevo anuncio')).toBeInTheDocument();
    });

    test('after cancelling an edit, "Nuevo anuncio" creates one instead of overwriting the old one', async () => {
        await renderBoard();
        fireEvent.click(within(await openEdit()).getByRole('button', { name: 'Cancelar' }));
        await dialogClosed();
        const form = await openNew();
        expect(within(form).getByText('Nuevo anuncio')).toBeInTheDocument();
        expect(title(form)).toHaveValue('');
        expect(content(form)).toHaveValue('');

        fill(form);
        save(form);
        await dialogClosed();
        expect(api.post).toHaveBeenCalledWith('/api/announcements', expect.objectContaining({ title: 'Anuncio nuevo' }));
        expect(api.put).not.toHaveBeenCalled();
    });

    test('cancelling keeps the draft and clears the errors', async () => {
        await renderBoard();
        const form = await openNew();
        type(title(form), 'Borrador');
        save(form);
        expect(await within(form).findByText('El contenido es obligatorio.')).toBeInTheDocument();
        fireEvent.click(within(form).getByRole('button', { name: 'Cancelar' }));
        await dialogClosed();
        const again = await openNew();
        expect(title(again)).toHaveValue('Borrador');
        expect(within(again).queryByText('El contenido es obligatorio.')).not.toBeInTheDocument();
        expect(within(again).queryByText('Corregí los errores antes de continuar.')).not.toBeInTheDocument();
    });

    test('an empty form shows every error until it is fixed', async () => {
        await renderBoard();
        const form = await openNew();
        save(form);
        for (const message of ['El título es obligatorio.', 'El contenido es obligatorio.', 'Corregí los errores antes de continuar.']) {
            expect(await within(form).findByText(message)).toBeInTheDocument();
        }
        expect(title(form)).toHaveClass('error-input');
        expect(within(form).getByRole('button', { name: 'Guardar' })).toBeDisabled();
        expect(api.post).not.toHaveBeenCalled();
        fill(form);
        expect(within(form).queryByText('Corregí los errores antes de continuar.')).not.toBeInTheDocument();
        expect(within(form).getByRole('button', { name: 'Guardar' })).toBeEnabled();
        expect(within(form).getByText('13/230 caracteres')).toBeInTheDocument();
        expect(within(form).getByText('31/5000 caracteres')).toBeInTheDocument();
    });

    test.each([
        ['title', ' ab ', 'El título debe tener al menos 3 caracteres.'],
        ['title', 't'.repeat(231), 'El título no puede exceder 230 caracteres.'],
        ['content', ' 123456789 ', 'El contenido debe tener al menos 10 caracteres.'],
        ['content', 'c'.repeat(5001), 'El contenido no puede exceder 5000 caracteres.'],
    ])('%s out of limits is rejected when leaving the field (%#)', async (field, value, message) => {
        await renderBoard();
        const form = await openNew();
        const input = field === 'title' ? title(form) : content(form);
        type(input, value);
        fireEvent.blur(input);
        expect(within(form).getByText(message)).toBeInTheDocument();
    });

    test.each([
        ['abc', '1234567890'],
        ['t'.repeat(230), 'c'.repeat(5000)],
    ])('the exact limits are accepted (%#)', async (titleValue, contentValue) => {
        await renderBoard();
        const form = await openNew();
        type(title(form), titleValue);
        type(content(form), contentValue);
        save(form);
        await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1));
        await dialogClosed();
    });

    test('rejects files that are not documents and keeps the valid ones', async () => {
        await renderBoard();
        const form = await openNew();
        pick(fileInputs(form)[1], [pdf, exe]);
        expect(within(form).getByText(/no fueron adjuntados:\s*virus\.exe: Extensión no permitida: \.exe/)).toBeInTheDocument();
        expect(within(form).getByText('1 archivo seleccionado')).toBeInTheDocument();
    });

    test('is blocked while saving', async () => {
        let finish;
        api.post.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
        await renderBoard();
        const form = await openNew();
        fill(form);
        save(form);
        expect(await within(form).findByRole('button', { name: 'Guardando...' })).toBeDisabled();
        expect(within(form).getByRole('button', { name: 'Cancelar' })).toBeDisabled();
        fireEvent.click(within(form).getByRole('button', { name: 'Close' }));
        fireEvent.keyDown(form, { key: 'Escape', code: 'Escape', keyCode: 27 });
        fireEvent.click(form);
        await act(() => new Promise((resolve) => { setTimeout(resolve, 400); }));
        expect(within(form).getByRole('button', { name: 'Guardando...' })).toBeInTheDocument();
        await act(async () => finish({ data: { id: 30 } }));
        await dialogClosed();
    });

    test.each([
        ['403', { status: 403 }, 'No tenés permiso para realizar esta acción', 1],
        ['404', { status: 404 }, 'El anuncio ya no existe.', 2],
        ['500', { status: 500, data: { error: 'Error interno' } }, 'Error al guardar el anuncio: Error interno', 1],
        ['400 on a field', { status: 400, data: { errors: { title: 'Título inválido' } } }, 'Título inválido', 1],
        ['400 on the content', { status: 400, data: { errors: { content: 'Contenido inválido' } } }, 'Contenido inválido', 1],
        ['400 on another field', { status: 400, data: { errors: { date: 'inválida' } } }, 'date: inválida', 1],
    ])('a %s error stays in the form', async (_, response, message, requests) => {
        api.post.mockRejectedValue({ response });
        await renderBoard();
        const form = await openNew();
        fill(form);
        save(form);
        expect(await within(form).findByText(message)).toBeInTheDocument();
        expect(title(form)).toHaveValue('Anuncio nuevo');
        await waitFor(() => expect(listRequests()).toHaveLength(requests));
    });

    test('a 400 on the title and another field shows both messages', async () => {
        api.post.mockRejectedValue({ response: { status: 400, data: { errors: { title: 'Título inválido', date: 'inválida' } } } });
        await renderBoard();
        const form = await openNew();
        fill(form);
        save(form);
        expect(await within(form).findByText('Título inválido')).toBeInTheDocument();
        expect(within(form).getByText('date: inválida')).toBeInTheDocument();
    });

    test('retrying a failed edit updates the same announcement', async () => {
        api.put.mockRejectedValueOnce({ response: { status: 500, data: { error: 'Error interno' } } });
        await renderBoard();
        const form = await openEdit();
        save(form);
        await within(form).findByText('Error al guardar el anuncio: Error interno');
        save(form);
        await dialogClosed();
        expect(api.put.mock.calls.map(([url]) => url)).toEqual(['/api/announcements/1', '/api/announcements/1']);
        expect(api.post).not.toHaveBeenCalled();
    });

    test('attachments added while editing are uploaded to that announcement', async () => {
        await renderBoard();
        const form = await openEdit();
        pick(fileInputs(form)[0], [png]);
        pick(fileInputs(form)[1], [pdf]);
        save(form);
        await dialogClosed();
        expect(api.post).toHaveBeenCalledTimes(1);
        const [url, formData] = api.post.mock.calls[0];
        expect(url).toBe('/api/announcements/1/files');
        expect(formData.getAll('images')).toEqual([png]);
        expect(formData.getAll('files')).toEqual([pdf]);
    });

    test('after a failed upload, retrying updates the new announcement instead of creating another', async () => {
        let uploads = 0;
        api.post.mockImplementation(async (url) => {
            if (!/files$/.test(url)) return { data: { id: 30 } };
            uploads += 1;
            if (uploads === 1) throw Object.assign(new Error('boom'), { response: { status: 500, data: { error: 'Sin espacio' } } });
            return { data: { uploaded: 1 } };
        });
        await renderBoard();
        const form = await openNew();
        fill(form);
        pick(fileInputs(form)[0], [png]);
        save(form);
        expect(await within(form).findByText(/El anuncio se guardó, pero no se pudieron subir los archivos: Sin espacio/)).toBeInTheDocument();
        expect(title(form)).toHaveValue('Anuncio nuevo');
        expect(within(form).getByRole('button', { name: 'Cerrar' })).toBeEnabled();
        expect(listRequests()).toHaveLength(2);

        save(form);
        await dialogClosed();
        expect(api.post.mock.calls.map(([url]) => url)).toEqual(['/api/announcements', '/api/announcements/30/files', '/api/announcements/30/files']);
        expect(api.put).toHaveBeenCalledWith('/api/announcements/30', expect.objectContaining({ title: 'Anuncio nuevo' }));
        expect(api.post.mock.calls[2][1].getAll('images')).toEqual([png]);
    });

    test('after closing a failed upload, "Nuevo anuncio" starts empty', async () => {
        api.post.mockImplementation(async (url) => {
            if (/files$/.test(url)) throw new Error('boom');
            return { data: { id: 30 } };
        });
        await renderBoard();
        const form = await openNew();
        fill(form);
        pick(fileInputs(form)[0], [png]);
        save(form);
        fireEvent.click(await within(form).findByRole('button', { name: 'Cerrar' }));
        await dialogClosed();
        const next = await openNew();
        expect(within(next).getByText('Nuevo anuncio')).toBeInTheDocument();
        expect(title(next)).toHaveValue('');
        expect(within(next).getByRole('button', { name: 'Cancelar' })).toBeInTheDocument();
    });

    test('a valid file can replace a rejected one', async () => {
        await renderBoard();
        const form = await openNew();
        pick(fileInputs(form)[1], [exe]);
        expect(within(form).queryByText(/archivos? seleccionado/)).not.toBeInTheDocument();
        pick(fileInputs(form)[1], [pdf]);
        expect(within(form).getByText('1 archivo seleccionado')).toBeInTheDocument();
    });

    test('without a session it does not save', async () => {
        localStorage.clear();
        await renderBoard();
        const form = await openNew();
        fill(form);
        save(form);
        expect(await within(form).findByText('Error al guardar el anuncio: Error al guardar el anuncio')).toBeInTheDocument();
        expect(api.post).not.toHaveBeenCalled();
    });

    test('a partial upload keeps the warning open and does not send the files again', async () => {
        api.post.mockImplementation(async (url) => ({ data: /files$/.test(url) ? { uploaded: 1, errors: ['foto.png: muy grande'] } : { id: 30 } }));
        await renderBoard();
        const form = await openNew();
        fill(form);
        pick(fileInputs(form)[0], [png]);
        pick(fileInputs(form)[1], [pdf]);
        save(form);
        expect(await within(form).findByText(/muy grande/)).toBeInTheDocument();
        expect(within(form).getByRole('button', { name: 'Cerrar' })).toBeEnabled();
        expect(within(form).queryByText(/seleccionad/)).not.toBeInTheDocument();
        expect(listRequests()).toHaveLength(2);

        save(form);
        await dialogClosed();
        expect(api.post).toHaveBeenCalledTimes(2);
        expect(api.put).toHaveBeenCalledWith('/api/announcements/30', expect.anything());
    });
});

describe('AnnouncementBoard – delete', () => {
    const remove = async () => {
        fireEvent.click(screen.getAllByTitle('Eliminar')[0]);
        await screen.findByText('¿Seguro que querés eliminar el anuncio "Reunión de equipo"?');
        fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }));
        await waitFor(() => expect(api.delete).toHaveBeenCalledWith('/api/announcements/1'));
    };

    test('reloads the list', async () => {
        await renderBoard();
        await remove();
        await waitFor(() => expect(listRequests()).toHaveLength(2));
        await dialogClosed();
    });

    test.each([
        ['403', { status: 403 }, 'No tenés permiso para realizar esta acción', 1],
        ['404', { status: 404 }, 'El anuncio ya no existe.', 2],
        ['400', { status: 400, data: { error: 'Falló' } }, 'Falló', 1],
        ['500', { status: 500, data: { error: 'boom' } }, 'Error al eliminar el anuncio', 1],
        ['unknown', undefined, 'Error al eliminar el anuncio', 1],
    ])('a %s error is shown in the dialog and keeps the board', async (_, response, message, requests) => {
        api.delete.mockRejectedValue({ response });
        await renderBoard();
        await remove();
        const confirmation = screen.getByRole('dialog');
        expect(await within(confirmation).findByText(message)).toBeInTheDocument();
        expect(listRequests()).toHaveLength(requests);
        expect(screen.getByText('Reunión de equipo')).toBeInTheDocument();
        fireEvent.click(within(confirmation).getByRole('button', { name: 'Cancelar' }));
        await dialogClosed();
        expect(screen.getByText('Reunión de equipo')).toBeInTheDocument();
    });

    test('a failed delete can be retried from the dialog', async () => {
        api.delete.mockRejectedValueOnce(new Error('boom'));
        await renderBoard();
        await remove();
        const confirmation = screen.getByRole('dialog');
        await within(confirmation).findByText('Error al eliminar el anuncio');
        fireEvent.click(within(confirmation).getByRole('button', { name: 'Eliminar' }));
        await dialogClosed();
        expect(api.delete).toHaveBeenCalledTimes(2);
        expect(listRequests()).toHaveLength(2);
    });

    test('deleting the only announcement of the last page goes to the previous one', async () => {
        totalPages = 2;
        await renderBoard();
        let deleted = false;
        api.delete.mockImplementation(async () => { deleted = true; });
        const previous = api.get.getMockImplementation();
        api.get.mockImplementation(async (url) => {
            if (!url.startsWith('/api/announcements?')) return previous(url);
            if (url.includes('page=0')) return { data: { content: [notice], totalPages: deleted ? 1 : 2 } };
            return { data: { content: deleted ? [] : [meeting], totalPages: deleted ? 1 : 2 } };
        });
        fireEvent.click(screen.getByRole('button', { name: 'Página 2' }));
        await waitFor(() => expect(screen.queryByText(`${'T'.repeat(50)}...`)).not.toBeInTheDocument());
        await remove();
        expect(await screen.findByText(`${'T'.repeat(50)}...`)).toBeInTheDocument();
        expect(screen.queryByText('Reunión de equipo')).not.toBeInTheDocument();
        expect(listRequests().at(-1)).toBe('/api/announcements?page=0&size=10');
    });
});
