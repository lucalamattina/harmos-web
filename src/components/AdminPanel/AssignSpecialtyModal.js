import React from 'react';
import { Button, Form, Modal } from 'react-bootstrap';

const AssignSpecialtyModal = ({ show, specialties, selected, onSelect, onHide, onSubmit }) => (
    <Modal show={show} onHide={onHide}>
        <Modal.Header closeButton>
            <Modal.Title>Asignar especialidad</Modal.Title>
        </Modal.Header>
        <Modal.Body>
            <Form onSubmit={onSubmit}>
                <Form.Group className="mb-3">
                    <Form.Label>Especialidad</Form.Label>
                    <Form.Select
                        value={selected ? selected.id : ''}
                        onChange={(e) => onSelect(specialties.find(s => String(s.id) === e.target.value) || null)}
                        required
                    >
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
