import React, { useEffect } from 'react';
import { Button, Modal } from 'react-bootstrap';
import { FaChevronLeft, FaChevronRight, FaTimes } from 'react-icons/fa';

const UNAVAILABLE_IMAGE = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZGRkIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtc2l6ZT0iMTgiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5JbWFnZW4gbm8gZGlzcG9uaWJsZTwvdGV4dD48L3N2Zz4=';

const imageSource = (image) => {
    if (typeof image === 'string') return image;
    if (typeof image === 'object' && image !== null) return image.variants?.original || image.url;
    return '';
};

const ViewerButton = ({ label, style, onClick, children }) => (
    <Button
        variant="link"
        className="position-absolute text-white"
        style={{ ...style, zIndex: 1050, fontSize: '1.5rem' }}
        onClick={onClick}
        aria-label={label}
    >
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
        <Modal show={show} onHide={onHide} size="xl" centered dialogClassName="image-modal">
            <Modal.Body className="p-0 position-relative" style={{ backgroundColor: 'rgba(0,0,0,0.9)' }}>
                <ViewerButton label="Cerrar" style={{ top: '10px', right: '10px' }} onClick={onHide}>
                    <FaTimes />
                </ViewerButton>

                {totalImages > 1 && (
                    <>
                        <ViewerButton label="Imagen anterior" style={{ top: '50%', left: '10px', transform: 'translateY(-50%)' }} onClick={onPrevious}>
                            <FaChevronLeft />
                        </ViewerButton>
                        <ViewerButton label="Imagen siguiente" style={{ top: '50%', right: '10px', transform: 'translateY(-50%)' }} onClick={onNext}>
                            <FaChevronRight />
                        </ViewerButton>
                    </>
                )}

                <div className="text-center p-3">
                    <img
                        src={imageSource(image)}
                        alt={`Imagen ${imageIndex + 1}`}
                        style={{ maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain' }}
                        onError={(e) => {
                            e.target.style.display = 'block';
                            e.target.src = UNAVAILABLE_IMAGE;
                        }}
                    />
                </div>

                {totalImages > 1 && (
                    <div
                        className="position-absolute text-white text-center"
                        style={{
                            bottom: '10px',
                            left: '50%',
                            transform: 'translateX(-50%)',
                            backgroundColor: 'rgba(0,0,0,0.7)',
                            padding: '5px 10px',
                            borderRadius: '15px',
                            fontSize: '0.9rem'
                        }}
                    >
                        {imageIndex + 1} de {totalImages}
                    </div>
                )}
            </Modal.Body>
        </Modal>
    );
};

export default ImageModal;
