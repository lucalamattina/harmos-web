import React, { forwardRef } from 'react';
import { Alert } from 'react-bootstrap';
import { FaExclamationCircle } from 'react-icons/fa';

const FormError = forwardRef(({ children }, ref) => (
    <Alert ref={ref} variant="danger" className="d-flex align-items-center mb-3">
        <FaExclamationCircle className="me-2" />
        <div style={{ whiteSpace: 'pre-line' }}>{children}</div>
    </Alert>
));

export default FormError;
