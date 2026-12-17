import React from 'react';
import { Form } from 'react-bootstrap';
import PasswordInput from '../PasswordInput/PasswordInput';
import FieldError from './FieldError';

/** Shows `help` under the field, or the character count when there is a maxLength. */
const ValidatedField = ({ controlId, className = 'mb-3', label, optional, error, help, ...control }) => (
    <Form.Group controlId={controlId} className={className}>
        <Form.Label data-optional={optional}>{label}</Form.Label>
        {control.type === 'password' ? (
            <PasswordInput {...control} toggleName={label.toLowerCase()} className={error ? 'error-input' : ''} />
        ) : (
            <Form.Control {...control} className={error ? 'error-input' : ''} />
        )}
        {help ? (
            <>
                {error && <FieldError>{error}</FieldError>}
                <Form.Text className="text-muted">{help}</Form.Text>
            </>
        ) : (
            <div className="d-flex justify-content-between">
                <div>{error && <FieldError>{error}</FieldError>}</div>
                {control.maxLength && (
                    <Form.Text className="text-muted">
                        {control.value.length}{`/${control.maxLength} caracteres`}
                    </Form.Text>
                )}
            </div>
        )}
    </Form.Group>
);

export default ValidatedField;
