import React from 'react';
import { Button } from 'react-bootstrap';

const FormActions = ({ onCancel, disabled }) => (
    <div className="d-flex gap-2 modal-form-actions">
        <Button variant="secondary" onClick={onCancel}>
            Cancelar
        </Button>
        <Button variant="primary" type="submit" disabled={disabled}>
            Guardar
        </Button>
    </div>
);

export default FormActions;
