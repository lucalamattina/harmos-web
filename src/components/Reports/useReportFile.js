import { useState } from 'react';
import { parseApiError } from '../../utils/apiErrors';
import { fetchReportFile, toViewerData, triggerDownload } from '../../utils/reportFiles';

export const useReportFile = (setError) => {
    const [show, setShow] = useState(false);
    const [fileData, setFileData] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [reportId, setReportId] = useState(null);
    const [viewerError, setViewerError] = useState(null);

    const preview = async (report) => {
        setViewerError(null);
        setFileData(null);
        setReportId(report.id);
        setIsLoading(true);
        setShow(true);
        try {
            const file = await fetchReportFile(report.id);
            setFileData(toViewerData(file));
        } catch (error) {
            console.error('Error al cargar archivo:', error);
            setViewerError(parseApiError(error, 'Error al cargar el archivo').message);
        } finally {
            setIsLoading(false);
        }
    };

    const download = async (report) => {
        try {
            const file = await fetchReportFile(report.id);
            if (!file?.download_url) {
                setError('URL de descarga no disponible');
                return;
            }
            triggerDownload(file.download_url, file.filename || 'reporte');
        } catch (error) {
            console.error('Error al descargar archivo:', error);
            setError(parseApiError(error, 'Error al descargar el archivo').message);
        }
    };

    const viewerProps = {
        show,
        onHide: () => setShow(false),
        fileData,
        isLoading,
        error: viewerError,
        onDownload: reportId ? () => download({ id: reportId }) : undefined,
    };

    return { preview, download, viewerProps };
};
