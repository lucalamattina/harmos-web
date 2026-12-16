import React, { useEffect } from 'react';
import { Button, Modal } from 'react-bootstrap';
import { FaChevronLeft, FaChevronRight, FaTimes } from 'react-icons/fa';

const UNAVAILABLE_IMAGE = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZGRkIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtc2l6ZT0iMTgiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5JbWFnZW4gbm8gZGlzcG9uaWJsZTwvdGV4dD48L3N2Zz4=';

const imageSource = (image) => {
    if (typeof image === 'string') return image;
    if (typeof image === 'object' && image !== null) return image.variants?.original || image.url;
    return '';
};

const ViewerButton = ({ label, position, onClick, children }) => (
    <Button variant="link" className={`image-modal-button image-modal-${position}`} onClick={onClick} aria-label={label}>
        {children}
    </Button>
);

const ImageModal = ({ show, onHide, image, imageIndex, totalImages, onPrevious, onNext }) => {
    useEffect(() => {
        if (!show) return undefined;
        const handleKeyDown = (e) => {
            if (e.key === 'ArrowLeft') onPrevious();
            else if (e.key === 'ArrowRight') onNext();
            else if (e.key === 'Escape') onHide();
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [show, onHide, onPrevious, onNext]);

    if (!image) return null;

    return (
        <Modal show={show} onHide={onHide} centered dialogClassName="image-modal">
            <Modal.Body>
                <ViewerButton label="Cerrar" position="close" onClick={onHide}>
                    <FaTimes />
                </ViewerButton>

                {totalImages > 1 && (
                    <>
                        <ViewerButton label="Imagen anterior" position="previous" onClick={onPrevious}>
                            <FaChevronLeft />
                        </ViewerButton>
                        <ViewerButton label="Imagen siguiente" position="next" onClick={onNext}>
                            <FaChevronRight />
                        </ViewerButton>
                    </>
                )}

                <img
                    src={imageSource(image)}
                    alt={`Imagen ${imageIndex + 1}`}
                    onError={(e) => { e.target.src = UNAVAILABLE_IMAGE; }}
                />

                {totalImages > 1 && (
                    <div className="image-modal-counter">
                        {imageIndex + 1} de {totalImages}
                    </div>
                )}
            </Modal.Body>
        </Modal>
    );
};

export default ImageModal;
