import React, { forwardRef } from 'react';
import { Alert } from 'react-bootstrap';
import { FaExclamationCircle } from 'react-icons/fa';

const FormError = forwardRef(({ children, className = '' }, ref) => (
    <Alert ref={ref} variant="danger" className={`d-flex align-items-center mb-3 ${className}`.trim()}>
        <FaExclamationCircle className="me-2 flex-shrink-0" />
        <div style={{ whiteSpace: 'pre-line' }}>{children}</div>
    </Alert>
));

export default FormError;
