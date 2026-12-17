import React, { useState } from 'react';
import { Button, Card } from 'react-bootstrap';
import { FaDownload, FaEdit, FaEye, FaTrash } from 'react-icons/fa';
import { useMobileDetection } from '../../hooks/useMobileDetection';
import { formatRelativeDate } from '../../utils/dateUtils';
import { MoreActionsMenu } from '../MobileCards/MobileCards';
import AnnouncementModal from './AnnouncementModal';
import AnnouncementViewers from './AnnouncementViewers';
import DownloadError from './DownloadError';
import { fileName, formatSpecialties, hideBrokenImage, imageUrl, usableFiles, usableImages } from './attachments';
import { useAnnouncementFiles } from './useAnnouncementFiles';

const MAX_TITLE_LENGTH = 50;
const MAX_CONTENT_LENGTH = 150;
const MAX_IMAGES = 6;
const MAX_FILES = 3;
const MAX_FILE_NAME_LENGTH = 15;

const truncateText = (text, maxLength) =>
    (!text || text.length <= maxLength ? text : text.slice(0, maxLength) + '...');

// Keeps the click from also opening the announcement.
const withoutOpening = (action) => (e) => {
    e.stopPropagation();
    action();
};

const CardImages = ({ images, onOpen }) => {
    if (images.length === 0) return null;
    return (
        <div className="announcement-images mb-3">
            <small className="text-muted d-block mb-2">
                <i className="bi bi-images me-1"></i>
                {images.length} {images.length > 1 ? 'imágenes' : 'imagen'}
            </small>
            <div className="d-flex flex-wrap gap-2">
                {images.slice(0, MAX_IMAGES).map((image, index) => (
                    <div key={index} className="position-relative">
                        <img
                            src={imageUrl(image)}
                            alt={`Imagen ${index + 1}`}
                            className="rounded"
                            style={{
                                width: '60px',
                                height: '60px',
                                objectFit: 'cover',
                                cursor: 'pointer',
                                border: '1px solid #dee2e6'
                            }}
                            onClick={withoutOpening(() => onOpen(index))}
                            onError={hideBrokenImage}
                            title="Click para ver imagen completa"
                        />
                    </div>
                ))}
                {images.length > MAX_IMAGES && (
                    <div
                        className="d-flex align-items-center justify-content-center rounded"
                        style={{
                            width: '60px',
                            height: '60px',
                            backgroundColor: '#f8f9fa',
                            border: '1px solid #dee2e6',
                            fontSize: '0.8rem'
                        }}
                    >
                        <small className="text-muted">+{images.length - MAX_IMAGES}</small>
                    </div>
                )}
            </div>
        </div>
    );
};

const FileButton = ({ title, onClick, children }) => (
    <Button
        variant="link"
        size="sm"
        className="p-0"
        style={{ fontSize: '0.7rem', color: 'var(--harmos-muted)' }}
        onClick={withoutOpening(onClick)}
        title={title}
    >
        {children}
    </Button>
);

const CardFiles = ({ files, onPreview, onDownload }) => {
    if (files.length === 0) return null;
    const plural = files.length > 1 ? 's' : '';
    return (
        <div className="announcement-files mb-3">
            <small className="text-muted d-block mb-2">
                <i className="bi bi-paperclip me-1"></i>
                {files.length} archivo{plural} adjunto{plural}
            </small>
            <div className="d-flex flex-wrap gap-1">
                {files.slice(0, MAX_FILES).map((file, index) => (
                    <div key={index} className="d-flex align-items-center gap-1">
                        <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                            <i className="bi bi-file-earmark me-1"></i>
                            {truncateText(fileName(file, index), MAX_FILE_NAME_LENGTH)}
                        </small>
                        <div className="d-flex gap-1">
                            <FileButton title="Ver archivo" onClick={() => onPreview(index)}>
                                <FaEye />
                            </FileButton>
                            <FileButton title="Descargar archivo" onClick={() => onDownload(index)}>
                                <FaDownload />
                            </FileButton>
                        </div>
                    </div>
                ))}
                {files.length > MAX_FILES && (
                    <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                        +{files.length - MAX_FILES} más
                    </small>
                )}
            </div>
        </div>
    );
};

const AnnouncementCard = ({ announcement, canModify, onEdit, onDelete }) => {
    const { id, title, content, date, createdByName, specialties, images, files } = announcement;
    const [showFull, setShowFull] = useState(false);
    const isMobile = useMobileDetection();
    const attachments = useAnnouncementFiles(id, images);

    return (
        <>
            <Card className="mb-3 announcement-card" onClick={() => setShowFull(true)}>
                {canModify && (
                    <div className="announcement-actions" onClick={e => e.stopPropagation()}>
                        {isMobile ? (
                            <MoreActionsMenu
                                label={`Más acciones para ${title}`}
                                onEdit={onEdit}
                                onDelete={onDelete}
                            />
                        ) : (
                            <>
                                <Button variant="link" size="sm" onClick={onEdit} title="Editar">
                                    <FaEdit size={18} />
                                </Button>
                                <Button variant="link" size="sm" onClick={onDelete} title="Eliminar">
                                    <FaTrash size={18} />
                                </Button>
                            </>
                        )}
                    </div>
                )}
                <CardImages images={usableImages(images)} onOpen={attachments.openImage} />
                <Card.Body>
                    <Card.Title>{truncateText(title, MAX_TITLE_LENGTH)}</Card.Title>
                    <div className="announcement-date">
                        <small>{formatRelativeDate(date)}</small>
                    </div>
                    <Card.Text>{truncateText(content, MAX_CONTENT_LENGTH)}</Card.Text>
                    <CardFiles
                        files={usableFiles(files)}
                        onPreview={attachments.previewFile}
                        onDownload={attachments.downloadFile}
                    />
                    <DownloadError message={attachments.downloadError} onClose={attachments.clearDownloadError} />
                    <Card.Footer className="text-muted">
                        <div className="announcement-meta">
                            <small>Autor: {createdByName}</small>
                            <small>Especialidades: {formatSpecialties(specialties)}</small>
                        </div>
                    </Card.Footer>
                </Card.Body>
            </Card>

            <AnnouncementModal
                show={showFull}
                onHide={() => setShowFull(false)}
                announcement={announcement}
            />

            <AnnouncementViewers files={attachments} />
        </>
    );
};

export default AnnouncementCard;
