import React from 'react';
import { Alert, Button, Form, Modal } from 'react-bootstrap';
import { FaExclamationCircle } from 'react-icons/fa';
import DoctorPicker from '../DoctorPicker/DoctorPicker';

const AddDoctorsModal = ({ show, onHide, onSubmit, error, selectedIds, onToggle, excludeIds, doctorOptions, specialties }) => (
    <Modal
        show={show}
        onHide={onHide}
        size="lg"
        centered
        className="modal-stacked"
        backdropClassName="modal-stacked-backdrop"
    >
        <Modal.Header closeButton>
            <Modal.Title>Agregar terapeutas</Modal.Title>
        </Modal.Header>
        <Modal.Body>
            <Form>
                <DoctorPicker
                    doctors={doctorOptions.doctors}
                    selectedIds={selectedIds}
                    onToggle={onToggle}
                    excludeIds={excludeIds}
                    searchTerm={doctorOptions.doctorSearchTerm}
                    onSearchChange={doctorOptions.setDoctorSearchTerm}
                    specialty={doctorOptions.doctorSpecialty}
                    onSpecialtyChange={doctorOptions.setDoctorSpecialty}
                    specialties={specialties}
                    emptyText="No hay terapeutas disponibles para agregar"
                />
                {error && (
                    <Alert variant="danger" className="d-flex align-items-center mt-3 mb-0">
                        <FaExclamationCircle className="me-2" />
                        <div>{error}</div>
                    </Alert>
                )}
            </Form>
        </Modal.Body>
        <Modal.Footer>
            <Button variant="secondary" onClick={onHide}>
                Cancelar
            </Button>
            <Button variant="primary" onClick={onSubmit} disabled={selectedIds.length === 0}>
                {selectedIds.length > 0 ? `Agregar (${selectedIds.length})` : 'Agregar'}
            </Button>
        </Modal.Footer>
    </Modal>
);

export default AddDoctorsModal;
