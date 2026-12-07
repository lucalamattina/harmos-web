import api from '../api/api';

export const fetchReportFile = async (reportId) => {
    const response = await api.get(`/api/reports/${reportId}/file`);
    return response.data;
};

export const toViewerData = (file) => {
    const ext = file.filename?.split('.').pop()?.toLowerCase() || 'pdf';
    return {
        filename: file.filename || 'Documento',
        document_type: ext,
        viewer_type: ext,
        download_url: file.download_url,
        direct_url: file.url,
        embed_url: file.url,
        url: file.url,
        preview_url: file.url,
        thumbnail_url: file.url,
        page_previews: []
    };
};

export const triggerDownload = (url, filename) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || 'documento';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};
