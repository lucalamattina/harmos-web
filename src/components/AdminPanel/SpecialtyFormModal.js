import React from 'react';
import { Form, Modal } from 'react-bootstrap';
import FormActions from './FormActions';
import FormError from '../FormError/FormError';
import ValidatedField from '../ValidatedField/ValidatedField';

const SpecialtyFormModal = ({ form }) => (
    <Modal show={form.show} onHide={form.close}>
        <Modal.Header closeButton>
            <Modal.Title>{form.isEditing ? 'Editar especialidad' : 'Nueva especialidad'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
            <Form onSubmit={form.submit}>
                {form.formError && <FormError>{form.formError}</FormError>}

                <ValidatedField
                    label="Nombre"
                    type="text"
                    placeholder="Nombre de la especialidad"
                    maxLength={100}
                    {...form.fieldProps('name')}
                />

                <FormActions onCancel={form.close} disabled={form.isBlocked} />
            </Form>
        </Modal.Body>
    </Modal>
);

export default SpecialtyFormModal;
