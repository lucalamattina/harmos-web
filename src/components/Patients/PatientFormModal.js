import React, { useEffect, useState } from 'react';
import { Button, Col, Form, Modal, Row } from 'react-bootstrap';
import { FaTimes } from 'react-icons/fa';
import api from '../../api/api';
import { useValidatedForm } from '../../hooks/useValidatedForm';
import { isForbiddenError, PERMISSION_DENIED_MESSAGE } from '../../utils/apiErrors';
import { showSaveError } from '../../utils/showSaveError';
import { PERSON_NAME_MAX_LENGTH, personValidators } from '../../utils/validators';
import FormError from '../FormError/FormError';
import FieldError from '../ValidatedField/FieldError';
import ValidatedField from '../ValidatedField/ValidatedField';
import DoctorPicker from '../DoctorPicker/DoctorPicker';
import { PATIENT_STATUS, statusLabel } from './patientStatus';
import SpecialtyBadge from '../SpecialtyBadge/SpecialtyBadge';

const EMPTY_VALUES = { firstName: '', lastName: '', phone: '', status: 'ACTIVE' };

const PatientFormModal = ({
    show,
    patient,
    statuses,
    doctors,
    specialties,
    doctorSearchTerm,
    onDoctorSearchChange,
    doctorSpecialty,
    onDoctorSpecialtyChange,
    onSaved,
    onHide,
}) => {
    const isEdit = Boolean(patient?.id);
    const form = useValidatedForm(EMPTY_VALUES, personValidators);
    const { values, setValues, clearErrors, formError, setFormError, fieldProps } = form;
    const [savedDoctorIds, setSavedDoctorIds] = useState([]);
    const [assignedDoctors, setAssignedDoctors] = useState([]);
    const [doctorsToAdd, setDoctorsToAdd] = useState([]);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!show) return;
        setValues(patient ? {
            firstName: patient.firstName || '',
            lastName: patient.lastName || '',
            phone: patient.phone || '',
            status: patient.status || 'ACTIVE',
        } : EMPTY_VALUES);
        const doctorsOfPatient = Array.isArray(patient?.doctors) ? patient.doctors : [];
        setAssignedDoctors(doctorsOfPatient);
        setSavedDoctorIds(doctorsOfPatient.map(d => d.id));
        setDoctorsToAdd([]);
        clearErrors();
    }, [show, patient, setValues, clearErrors]);

    const toggleDoctorToAdd = (doctorId) => {
        setDoctorsToAdd(prev => (prev.includes(doctorId) ? prev.filter(id => id !== doctorId) : [...prev, doctorId]));
    };

    const create = () => api.post('/api/patients', { ...values, doctorIds: doctorsToAdd, doctorSpecialties: [] });

    // Returns the first error; what did get saved is remembered so a retry only sends the rest.
    const updateDoctors = async () => {
        const chosenIds = [...assignedDoctors.map(d => d.id), ...doctorsToAdd];
        const removedIds = savedDoctorIds.filter(id => !chosenIds.includes(id));
        const addedIds = chosenIds.filter(id => !savedDoctorIds.includes(id));
        const url = (id) => `/api/patients/${patient.id}/doctors/${id}`;

        const removals = await Promise.allSettled(removedIds.map(id => api.delete(url(id))));
        const additions = await Promise.allSettled(addedIds.map(id => api.post(url(id))));

        const succeeded = (ids, results) => ids.filter((_, i) => results[i].status === 'fulfilled');
        const gone = succeeded(removedIds, removals);
        setSavedDoctorIds([...savedDoctorIds.filter(id => !gone.includes(id)), ...succeeded(addedIds, additions)]);
        return [...removals, ...additions].find(({ status }) => status === 'rejected')?.reason;
    };

    const handleSave = async () => {
        if (!form.validateAll()) return;

        setSaving(true);
        try {
            if (isEdit) {
                await api.put(`/api/patients/${patient.id}`, values);
                const doctorsError = await updateDoctors();
                if (doctorsError) {
                    console.error('Error al guardar los terapeutas del paciente:', doctorsError);
                    const reason = isForbiddenError(doctorsError) ? `\n${PERMISSION_DENIED_MESSAGE}.` : '';
                    setFormError(`Los datos del paciente se guardaron, pero no se pudieron actualizar todos los terapeutas.${reason}\nTocá "Guardar" para reintentar.`);
                    await onSaved();
                    return;
                }
            } else {
                await create();
            }
            await onSaved();
            onHide();
        } catch (err) {
            console.error('Error al guardar el paciente:', err);
            if (isEdit && err.response?.status === 404) {
                await onSaved();
                onHide();
            } else {
                showSaveError(form, err, 'Error al guardar el paciente');
            }
        } finally {
            setSaving(false);
        }
    };

    const statusOptions = statuses.length > 0 ? statuses : Object.keys(PATIENT_STATUS);

    return (
        <Modal show={show} onHide={saving ? undefined : onHide} size="lg">
            <Modal.Header closeButton>
                <Modal.Title>{isEdit ? 'Editar paciente' : 'Nuevo paciente'}</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <Form onSubmit={(e) => e.preventDefault()}>
                    <h6 className="mb-3">
                        <i className="bi bi-person-badge me-2"></i>
                        Datos del paciente
                    </h6>
                    <Row className="g-3 mb-4">
                        <Col md={6}>
                            <ValidatedField
                                controlId="patient-first-name"
                                className=""
                                label="Nombre"
                                type="text"
                                placeholder="Nombre del paciente"
                                maxLength={PERSON_NAME_MAX_LENGTH}
                                {...fieldProps('firstName')}
                            />
                        </Col>
                        <Col md={6}>
                            <ValidatedField
                                controlId="patient-last-name"
                                className=""
                                label="Apellido"
                                type="text"
                                placeholder="Apellido del paciente"
                                maxLength={PERSON_NAME_MAX_LENGTH}
                                {...fieldProps('lastName')}
                            />
                        </Col>
                        <Col md={6}>
                            <ValidatedField
                                controlId="patient-phone"
                                className=""
                                label="Teléfono"
                                type="tel"
                                placeholder="Número de teléfono"
                                maxLength={20}
                                help="Con código de área, por ejemplo 11-4455-1023."
                                {...fieldProps('phone')}
                            />
                        </Col>
                        <Col md={6}>
                            <Form.Group controlId="patient-status">
                                <Form.Label>Estado</Form.Label>
                                <Form.Select value={values.status} onChange={fieldProps('status').onChange}>
                                    {statusOptions.map(status => (
                                        <option key={status} value={status}>{statusLabel(status)}</option>
                                    ))}
                                </Form.Select>
                                {fieldProps('status').error && <FieldError>{fieldProps('status').error}</FieldError>}
                            </Form.Group>
                        </Col>
                    </Row>

                    {isEdit && (
                        <>
                            <hr />
                            <h6 className="mb-3">
                                <i className="bi bi-people me-2"></i>
                                Terapeutas asignados ({assignedDoctors.length})
                            </h6>
                            {assignedDoctors.length > 0 ? (
                                <div className="doctors-list mb-4">
                                    {assignedDoctors.map(doctor => (
                                        <div key={doctor.id} className="doctor-item p-2 mb-2 border rounded">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <div>
                                                    <span className="fw-medium">{doctor.name}</span>
                                                    {doctor.specialty && (
                                                        <div className="mt-1">
                                                            <SpecialtyBadge name={doctor.specialty} />
                                                        </div>
                                                    )}
                                                </div>
                                                <Button
                                                    variant="outline-secondary"
                                                    size="sm"
                                                    onClick={() => setAssignedDoctors(prev => prev.filter(d => d.id !== doctor.id))}
                                                    title="Quitar terapeuta"
                                                    aria-label={`Quitar a ${doctor.name}`}
                                                >
                                                    <FaTimes aria-hidden="true" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-muted mb-4">No hay terapeutas asignados actualmente.</div>
                            )}
                        </>
                    )}

                    <hr />
                    <h6 className="mb-3">
                        <i className="bi bi-plus-circle me-2"></i>
                        {isEdit ? 'Agregar terapeutas' : 'Terapeutas (opcional)'}
                    </h6>
                    <DoctorPicker
                        doctors={doctors}
                        selectedIds={doctorsToAdd}
                        onToggle={toggleDoctorToAdd}
                        excludeIds={assignedDoctors.map(d => d.id)}
                        searchTerm={doctorSearchTerm}
                        onSearchChange={onDoctorSearchChange}
                        specialty={doctorSpecialty}
                        onSpecialtyChange={onDoctorSpecialtyChange}
                        specialties={specialties}
                        emptyText={isEdit ? 'No hay terapeutas disponibles para agregar' : undefined}
                    />

                    {formError && <FormError className="mt-3">{formError}</FormError>}
                </Form>
            </Modal.Body>
            <Modal.Footer>
                <Button variant="secondary" onClick={onHide} disabled={saving}>
                    Cancelar
                </Button>
                <Button variant="primary" onClick={handleSave} disabled={saving || form.isBlocked}>
                    {saving ? (
                        <>
                            <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                            Guardando...
                        </>
                    ) : 'Guardar'}
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default PatientFormModal;
