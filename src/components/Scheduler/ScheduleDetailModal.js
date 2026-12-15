import React from 'react';
import { Button, Modal } from 'react-bootstrap';

const ScheduleDetailModal = ({ show, event, isAdmin, onHide, onDelete }) => (
    <Modal show={show} onHide={onHide}>
        <Modal.Header closeButton>
            <Modal.Title>Horario</Modal.Title>
        </Modal.Header>
        <Modal.Body>
            <p><strong>Terapeuta:</strong> {event?.doctorName}</p>
            <p><strong>Paciente:</strong> {event?.patientName}</p>
            <p><strong>Hora:</strong> {event?.scheduleTime}</p>
        </Modal.Body>
        <Modal.Footer>
            {isAdmin &&
                <Button variant="danger" onClick={onDelete}>
                    Eliminar
                </Button>
            }
            <Button variant="primary" onClick={onHide}>
                Cerrar
            </Button>
        </Modal.Footer>
    </Modal>
);

export default ScheduleDetailModal;
