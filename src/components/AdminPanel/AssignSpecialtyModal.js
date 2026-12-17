import React from 'react';
import { Button, Form, Modal } from 'react-bootstrap';
import FormError from '../FormError/FormError';

const AssignSpecialtyModal = ({ form, specialties }) => (
    <Modal show={form.show} onHide={form.close}>
        <Modal.Header closeButton>
            <Modal.Title>Asignar especialidad</Modal.Title>
        </Modal.Header>
        <Modal.Body>
            <Form onSubmit={form.submit}>
                {form.error && <FormError>{form.error}</FormError>}
                <Form.Group className="mb-3">
                    <Form.Label>Especialidad</Form.Label>
                    <Form.Select value={form.specialtyId} onChange={(e) => form.setSpecialtyId(e.target.value)} required>
                        <option value="">Seleccionar especialidad</option>
                        {specialties.map(specialty => (
                            <option key={specialty.id} value={specialty.id}>
                                {specialty.name}
                            </option>
                        ))}
                    </Form.Select>
                </Form.Group>
                <Button variant="primary" type="submit">
                    Asignar especialidad
                </Button>
            </Form>
        </Modal.Body>
    </Modal>
);

export default AssignSpecialtyModal;
