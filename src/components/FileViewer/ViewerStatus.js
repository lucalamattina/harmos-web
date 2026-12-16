import React from 'react';
import { Spinner } from 'react-bootstrap';

export const Loading = ({ children }) => (
    <div className="file-viewer-loading">
        <Spinner animation="border" variant="primary" />
        <p>{children}</p>
    </div>
);

export const Message = ({ icon = 'bi-file-earmark-text', title, children }) => (
    <div className="file-viewer-message">
        <i className={`bi ${icon}`} aria-hidden="true"></i>
        <h5>{title}</h5>
        {children}
    </div>
);
