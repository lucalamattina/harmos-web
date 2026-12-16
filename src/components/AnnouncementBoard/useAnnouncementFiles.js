import { useState } from 'react';
import api from '../../api/api';
import { triggerDownload } from '../../utils/reportFiles';

const toViewerData = (file) => ({
    filename: file.filename || 'Documento',
    document_type: file.document_type || 'pdf',
    viewer_type: file.document_type || 'pdf',
    download_url: file.download_url || file.url,
    direct_url: file.direct_url || file.url,
    embed_url: file.embed_url || file.url,
    url: file.url,
    page_previews: file.pages || [],
    preview_url: file.preview_url,
});

/** Image viewer, file viewer and downloads of one announcement. */
export const useAnnouncementFiles = (announcementId, listedImages) => {
    const [detailedImages, setDetailedImages] = useState(null);
    const [imageIndex, setImageIndex] = useState(0);
    const [image, setImage] = useState(null);
    const [showImage, setShowImage] = useState(false);
    const [showFile, setShowFile] = useState(false);
    const [fileData, setFileData] = useState(null);
    const [isLoadingFile, setIsLoadingFile] = useState(false);
    const [fileError, setFileError] = useState(null);
    const [downloadError, setDownloadError] = useState(null);

    const images = detailedImages || listedImages || [];

    const fetchFiles = async () => {
        const response = await api.get(`/api/announcements/${announcementId}/files`);
        return response.data;
    };

    const selectImage = (index) => {
        setImage(images[index]);
        setImageIndex(index);
    };

    const openImage = async (index) => {
        try {
            setDetailedImages((await fetchFiles()).images);
        } catch (err) {
            console.error('Error al cargar las imágenes:', err);
        }
        if (images.length > 0) {
            selectImage(index);
            setShowImage(true);
        }
    };

    const previewFile = async (index) => {
        try {
            setIsLoadingFile(true);
            setFileError(null);
            setShowFile(true);
            const files = (await fetchFiles()).files || [];
            if (files.length > index) {
                setFileData(toViewerData(files[index]));
            } else {
                setFileError('Archivo no encontrado');
            }
        } catch (error) {
            console.error('Error al cargar archivo:', error);
            setFileError('Error al cargar el archivo');
        } finally {
            setIsLoadingFile(false);
        }
    };

    const downloadFile = async (index) => {
        setDownloadError(null);
        try {
            const file = ((await fetchFiles()).files || [])[index];
            if (!file?.download_url) {
                setDownloadError('No se encontró el archivo para descargar.');
                return;
            }
            triggerDownload(file.download_url, file.filename || 'documento');
        } catch (error) {
            console.error('Error al descargar archivo:', error);
            setDownloadError('No se pudo descargar el archivo. Probá de nuevo.');
        }
    };

    return {
        openImage,
        previewFile,
        downloadFile,
        downloadError,
        clearDownloadError: () => setDownloadError(null),
        imageModalProps: {
            show: showImage,
            onHide: () => setShowImage(false),
            image,
            imageIndex,
            totalImages: images.length,
            onPrevious: () => selectImage(imageIndex > 0 ? imageIndex - 1 : images.length - 1),
            onNext: () => selectImage(imageIndex < images.length - 1 ? imageIndex + 1 : 0),
        },
        fileViewerProps: {
            show: showFile,
            onHide: () => {
                setShowFile(false);
                setFileData(null);
                setFileError(null);
            },
            fileData,
            isLoading: isLoadingFile,
            error: fileError,
        },
    };
};
