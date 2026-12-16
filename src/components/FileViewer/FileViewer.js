import React, { useEffect, useState } from 'react';
import { Modal, Button, Spinner, Alert } from 'react-bootstrap';
import { FaDownload, FaExternalLinkAlt, FaTimes } from 'react-icons/fa';
import { triggerDownload } from '../../utils/reportFiles';
import { canEmbedPdf, decodeText, fileKind } from './fileKinds';
import './FileViewer.css';

const OFFICE_VIEWER_URL = 'https://view.officeapps.live.com/op/embed.aspx?src=';
// Hides the browser's own PDF toolbar, which has a second download button.
const PDF_OPTIONS = '#toolbar=0&navpanes=0';

const viewUrl = (file) => file.embed_url || file.direct_url || file.url;

const Loading = ({ children }) => (
    <div className="file-viewer-loading">
        <Spinner animation="border" variant="primary" />
        <p>{children}</p>
    </div>
);

const Message = ({ icon = 'bi-file-earmark-text', title, children }) => (
    <div className="file-viewer-message">
        <i className={`bi ${icon}`} aria-hidden="true"></i>
        <h5>{title}</h5>
        {children}
    </div>
);

const FramePreview = ({ src, filename }) => {
    const [loading, setLoading] = useState(true);
    return (
        <div className="file-viewer-frame">
            {loading && <Loading>Cargando documento...</Loading>}
            <iframe src={src} title={`Visualizador de ${filename}`} onLoad={() => setLoading(false)} />
        </div>
    );
};

const PdfPreview = ({ file }) => {
    if (canEmbedPdf()) return <FramePreview src={viewUrl(file) + PDF_OPTIONS} filename={file.filename} />;
    return (
        <Message icon="bi-file-earmark-pdf" title="Documento PDF">
            <p>Se abre en otra pestaña para que puedas leerlo completo.</p>
            <a className="btn btn-primary" href={viewUrl(file)} target="_blank" rel="noopener noreferrer">
                <FaExternalLinkAlt className="me-2" aria-hidden="true" />
                Abrir PDF
            </a>
        </Message>
    );
};

const ImagePreview = ({ file }) => {
    const [failed, setFailed] = useState(false);
    if (failed) {
        return (
            <Message icon="bi-file-earmark-image" title="No se pudo cargar la imagen">
                <p>Probá descargarla para verla en tu dispositivo.</p>
            </Message>
        );
    }
    return (
        <div className="file-viewer-image">
            <img src={viewUrl(file)} alt={file.filename} onError={() => setFailed(true)} />
        </div>
    );
};

const TextPreview = ({ file }) => {
    const [text, setText] = useState(null);
    const [failed, setFailed] = useState(false);
    const url = viewUrl(file);

    useEffect(() => {
        let active = true;
        const load = async () => {
            try {
                const response = await fetch(url);
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const content = decodeText(await response.arrayBuffer());
                if (active) setText(content);
            } catch (error) {
                console.error('Error al cargar el texto:', error);
                if (active) setFailed(true);
            }
        };
        load();
        return () => { active = false; };
    }, [url]);

    if (failed) {
        return (
            <Message title="No se pudo cargar el archivo">
                <p>Probá descargarlo para abrirlo en tu dispositivo.</p>
            </Message>
        );
    }
    if (text === null) return <Loading>Cargando documento...</Loading>;
    return <pre className="file-viewer-text">{text}</pre>;
};

const UnsupportedPreview = () => (
    <Message title="Vista previa no disponible">
        <p>Este tipo de archivo no se puede ver acá. Descargalo para abrirlo con la aplicación que corresponda.</p>
    </Message>
);

const Preview = ({ file }) => {
    switch (fileKind(file.filename)) {
        case 'pdf':
            return <PdfPreview file={file} />;
        case 'office':
            return <FramePreview src={OFFICE_VIEWER_URL + encodeURIComponent(viewUrl(file))} filename={file.filename} />;
        case 'image':
            return <ImagePreview file={file} />;
        case 'text':
            return <TextPreview file={file} />;
        default:
            return <UnsupportedPreview />;
    }
};

const FileViewer = ({ show, onHide, fileData, isLoading, error, onDownload }) => {
    if (!show) return null;

    const download = () => {
        if (onDownload) onDownload();
        else triggerDownload(fileData.download_url, fileData.filename);
    };

    const renderBody = () => {
        if (isLoading) return <Loading>Cargando archivo...</Loading>;
        if (error) {
            return (
                <div className="file-viewer-error">
                    <Alert variant="danger">
                        <Alert.Heading>Error al cargar el archivo</Alert.Heading>
                        <p className="mb-0">{typeof error === 'string' ? error : error.message || 'Error al cargar el archivo'}</p>
                    </Alert>
                </div>
            );
        }
        if (!fileData) {
            return (
                <div className="file-viewer-error">
                    <Alert variant="warning">No hay datos del archivo disponibles</Alert>
                </div>
            );
        }
        return <Preview key={viewUrl(fileData)} file={fileData} />;
    };

    const filename = fileData?.filename || 'Archivo';

    return (
        <Modal show={show} onHide={onHide} centered dialogClassName="file-viewer-modal">
            <Modal.Header className="file-viewer-header">
                <Modal.Title title={filename}>{filename}</Modal.Title>
                {fileData?.download_url && (
                    <Button variant="light" className="file-viewer-download" onClick={download}>
                        <FaDownload aria-hidden="true" />
                        Descargar
                    </Button>
                )}
                <Button variant="link" className="file-viewer-close" onClick={onHide} aria-label="Cerrar">
                    <FaTimes />
                </Button>
            </Modal.Header>
            <Modal.Body className="file-viewer-body">{renderBody()}</Modal.Body>
        </Modal>
    );
};

export default FileViewer;
