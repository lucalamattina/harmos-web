import React from 'react';
import { FaExclamationCircle } from 'react-icons/fa';

const FieldError = ({ children, fontSize = '0.875rem' }) => (
    <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize }}>
        <FaExclamationCircle className="me-1" /> {children}
    </div>
);

export default FieldError;
