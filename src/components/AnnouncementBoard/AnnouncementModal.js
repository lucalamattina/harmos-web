import React from 'react';
import { Button, Modal } from 'react-bootstrap';
import { formatDate } from '../../utils/dateUtils';
import AnnouncementViewers from './AnnouncementViewers';
import DownloadError from './DownloadError';
import { fileName, formatSpecialties, hideBrokenImage, imageUrl, usableFiles, usableImages } from './attachments';
import { useAnnouncementFiles } from './useAnnouncementFiles';

const highlight = (scale, borderColor) => (e) => {
    e.target.style.transform = `scale(${scale})`;
    e.target.style.borderColor = borderColor;
};

const DetailImages = ({ images, onOpen }) => {
    if (!Array.isArray(images) || images.length === 0) return null;
    return (
        <div className="mb-4">
            <h6 className="mb-3">
                <i className="bi bi-image me-2"></i>
                Imágenes ({images.length})
            </h6>
            <div className="d-flex flex-wrap gap-3">
                {usableImages(images).map((image, index) => (
                    <div key={index} className="position-relative">
                        <img
                            src={imageUrl(image)}
                            alt={`Imagen ${index + 1}`}
                            className="rounded shadow-sm"
                            style={{
                                width: '120px',
                                height: '120px',
                                objectFit: 'cover',
                                cursor: 'pointer',
                                border: '2px solid #e9ecef',
                                transition: 'transform 0.2s ease, border-color 0.2s ease'
                            }}
                            onClick={() => onOpen(index)}
                            onError={hideBrokenImage}
                            onMouseEnter={highlight(1.05, 'var(--harmos-primary)')}
                            onMouseLeave={highlight(1, '#e9ecef')}
                            title="Click para ver imagen completa"
                        />
                        <div className="position-absolute top-0 end-0 p-1">
                            <button
                                className="btn btn-sm btn-light"
                                onClick={() => onOpen(index)}
                                title="Ver imagen completa"
                                style={{ opacity: 0.9, fontSize: '0.7rem', padding: '2px 6px' }}
                            >
                                <i className="bi bi-arrows-fullscreen"></i>
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const DetailFiles = ({ files, onPreview, onDownload }) => {
    if (!Array.isArray(files) || files.length === 0) return null;
    return (
        <div className="mb-4">
            <h6 className="mb-3">
                <i className="bi bi-paperclip me-2"></i>
                Archivos adjuntos
            </h6>
            <div className="list-group">
                {usableFiles(files).map((file, index) => (
                    <div key={index} className="list-group-item d-flex align-items-center">
                        <i className="bi bi-file-earmark me-2"></i>
                        <span className="flex-grow-1">{fileName(file, index)}</span>
                        <div className="d-flex gap-2">
                            <button
                                className="btn btn-sm btn-outline-secondary"
                                onClick={() => onPreview(index)}
                                title="Ver documento"
                            >
                                <i className="bi bi-eye"></i>
                            </button>
                            <button
                                className="btn btn-sm btn-outline-primary"
                                onClick={() => onDownload(index)}
                                title="Descargar archivo"
                            >
                                <i className="bi bi-download"></i>
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const AnnouncementModal = ({ show, onHide, announcement, authorName = 'Cargando...' }) => {
    const attachments = useAnnouncementFiles(announcement?.id, announcement?.images);

    if (!announcement) return null;

    const close = () => {
        attachments.clearDownloadError();
        onHide();
    };

    return (
        <Modal show={show} onHide={close} size="lg" dialogClassName="modal-dialog-responsive" centered>
            <Modal.Header className="border-bottom-0 sticky-top bg-white" style={{ zIndex: 1031 }}>
                <Modal.Title>{announcement.title}</Modal.Title>
            </Modal.Header>
            <div className="announcement-metadata sticky-top bg-light mb-0 p-3" style={{ top: '56px', zIndex: 1030, borderRadius: 0 }}>
                <div className="d-flex justify-content-between align-items-center">
                    <div>
                        <small className="text-muted">
                            <i className="bi bi-calendar me-1"></i>
                            {formatDate(announcement.date)}
                        </small>
                        <small className="text-muted ms-3">
                            <i className="bi bi-person me-1"></i>
                            {authorName}
                        </small>
                    </div>
                    <div>
                        <small className="text-muted">
                            <i className="bi bi-tags me-1"></i>
                            {formatSpecialties(announcement.specialties)}
                        </small>
                    </div>
                </div>
            </div>
            <Modal.Body>
                <DetailImages images={announcement.images} onOpen={attachments.openImage} />
                <DetailFiles
                    files={announcement.files}
                    onPreview={attachments.previewFile}
                    onDownload={attachments.downloadFile}
                />
                <DownloadError message={attachments.downloadError} onClose={attachments.clearDownloadError} />
                <div className="announcement-content" style={{ paddingTop: '8px' }}>
                    <h6 className="mb-3">
                        <i className="bi bi-card-text me-2"></i>
                        Contenido
                    </h6>
                    <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>
                        {announcement.content}
                    </div>
                </div>
            </Modal.Body>
            <Modal.Footer className="border-0 d-flex justify-content-center">
                <Button variant="primary" onClick={close} className="px-5">
                    Cerrar
                </Button>
            </Modal.Footer>

            <AnnouncementViewers files={attachments} />
        </Modal>
    );
};

export default AnnouncementModal;
