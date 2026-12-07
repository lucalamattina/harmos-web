import api from '../api/api';
import { fetchReportFile, toViewerData, triggerDownload } from './reportFiles';

jest.mock('../api/api', () => ({ __esModule: true, default: { get: jest.fn() } }));

describe('reportFiles', () => {
    afterEach(() => jest.clearAllMocks());

    test('fetchReportFile asks the API for a fresh file URL', async () => {
        api.get.mockResolvedValue({ data: { url: 'https://view', download_url: 'https://dl', filename: 'a.pdf' } });

        const file = await fetchReportFile(7);

        expect(api.get).toHaveBeenCalledWith('/api/reports/7/file');
        expect(file.download_url).toBe('https://dl');
    });

    test('fetchReportFile propagates API errors', async () => {
        api.get.mockRejectedValue({ response: { status: 403 } });

        await expect(fetchReportFile(7)).rejects.toEqual({ response: { status: 403 } });
    });

    test('toViewerData uses the view URL for display and the download URL for downloads', () => {
        const data = toViewerData({ url: 'https://view', download_url: 'https://dl', filename: 'Informe.DOCX' });

        expect(data.document_type).toBe('docx');
        expect(data.url).toBe('https://view');
        expect(data.embed_url).toBe('https://view');
        expect(data.direct_url).toBe('https://view');
        expect(data.download_url).toBe('https://dl');
        expect(data.filename).toBe('Informe.DOCX');
    });

    test('toViewerData falls back to pdf when there is no filename', () => {
        const data = toViewerData({ url: 'https://view' });

        expect(data.document_type).toBe('pdf');
        expect(data.filename).toBe('Documento');
    });

    test('triggerDownload clicks a temporary link', () => {
        const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

        triggerDownload('https://dl', 'a.pdf');

        expect(click).toHaveBeenCalledTimes(1);
        expect(document.querySelector('a[href="https://dl"]')).toBeNull();
        click.mockRestore();
    });
});
