import React from 'react';
import { Form } from 'react-bootstrap';
import { FaExclamationCircle } from 'react-icons/fa';

const ERROR_STYLE = { border: '2px solid #d00', background: '#fff6f6' };

const FieldError = ({ children }) => (
    <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
        <FaExclamationCircle className="me-1" /> {children}
    </div>
);

/** Shows `help` under the field, or the character count when there is none. */
const ValidatedField = ({ label, optional, error, help, ...control }) => (
    <Form.Group className="mb-3">
        <Form.Label data-optional={optional}>{label}</Form.Label>
        <Form.Control
            {...control}
            style={error ? ERROR_STYLE : {}}
            className={error ? 'error-input' : ''}
        />
        {help ? (
            <>
                {error && <FieldError>{error}</FieldError>}
                <Form.Text className="text-muted">{help}</Form.Text>
            </>
        ) : (
            <div className="d-flex justify-content-between">
                <div>{error && <FieldError>{error}</FieldError>}</div>
                <Form.Text className="text-muted">
                    {control.value.length}{`/${control.maxLength} caracteres`}
                </Form.Text>
            </div>
        )}
    </Form.Group>
);

export default ValidatedField;
