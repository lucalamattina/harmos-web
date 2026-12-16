import React from 'react';
import { Alert } from 'react-bootstrap';

const DownloadError = ({ message, onClose }) => {
    if (!message) return null;
    return (
        <div onClick={(e) => e.stopPropagation()}>
            <Alert variant="danger" dismissible onClose={onClose} closeLabel="Cerrar aviso" className="mb-3">
                {message}
            </Alert>
        </div>
    );
};

export default DownloadError;
