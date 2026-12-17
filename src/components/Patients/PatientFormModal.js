import React, { useEffect, useState } from 'react';
import { Alert, Button, Col, Form, Modal, Row } from 'react-bootstrap';
import { FaExclamationCircle, FaTimes } from 'react-icons/fa';
import api from '../../api/api';
import { parseApiError, isForbiddenError, PERMISSION_DENIED_MESSAGE } from '../../utils/apiErrors';
import DoctorPicker from '../DoctorPicker/DoctorPicker';
import { PATIENT_STATUS, statusLabel } from './patientStatus';
import SpecialtyBadge from '../SpecialtyBadge/SpecialtyBadge';

const EMPTY_VALUES = { firstName: '', lastName: '', phone: '', status: 'ACTIVE' };
const NAME_MAX = 50;

const validateName = (value, field) => {
    if (!value || value.trim().length === 0) return `El ${field} es obligatorio.`;
    if (value.trim().length < 2) return `El ${field} debe tener al menos 2 caracteres.`;
    if (value.length > NAME_MAX) return `El ${field} no puede exceder ${NAME_MAX} caracteres.`;
    return '';
};

const validatePhone = (value) => {
    if (!value || value.trim().length === 0) return 'El teléfono es obligatorio.';
    if (!/^[\d\s\-()+ ]{7,20}$/.test(value.trim())) return 'Ingresá un número de teléfono válido (7-20 dígitos).';
    return '';
};

const validate = (values) => ({
    firstName: validateName(values.firstName, 'nombre'),
    lastName: validateName(values.lastName, 'apellido'),
    phone: validatePhone(values.phone),
});

const FieldError = ({ children }) => (
    <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
        <FaExclamationCircle className="me-1" /> {children}
    </div>
);

const TextField = ({ id, label, type = 'text', placeholder, value, maxLength, onChange, onBlur, error, serverError, hint }) => (
    <Form.Group controlId={id}>
        <Form.Label>{label}</Form.Label>
        <Form.Control
            type={type}
            placeholder={placeholder}
            value={value}
            maxLength={maxLength}
            onChange={onChange}
            onBlur={onBlur}
            className={error ? 'error-input' : ''}
        />
        <div className="d-flex justify-content-between gap-2">
            <div>
                {error && <FieldError>{error}</FieldError>}
                {serverError && <FieldError>{serverError}</FieldError>}
                {hint && !error && !serverError && <Form.Text className="text-muted">{hint}</Form.Text>}
            </div>
            {maxLength === NAME_MAX && (
                <Form.Text className="text-muted text-nowrap">{value.length}/{NAME_MAX} caracteres</Form.Text>
            )}
        </div>
    </Form.Group>
);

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
    const [values, setValues] = useState(EMPTY_VALUES);
    const [savedDoctorIds, setSavedDoctorIds] = useState([]);
    const [assignedDoctors, setAssignedDoctors] = useState([]);
    const [doctorsToAdd, setDoctorsToAdd] = useState([]);
    const [touched, setTouched] = useState({});
    const [serverErrors, setServerErrors] = useState({});
    const [formError, setFormError] = useState('');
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
        setTouched({});
        setServerErrors({});
        setFormError('');
    }, [show, patient]);

    const errors = validate(values);
    const visibleError = (field) => (touched[field] ? errors[field] : '');
    const hasVisibleErrors = Object.keys(errors).some(visibleError);

    const setField = (field) => (e) => {
        const { value } = e.target;
        setValues(prev => ({ ...prev, [field]: value }));
        setFormError('');
        setServerErrors(prev => {
            const { [field]: _removed, ...rest } = prev;
            return rest;
        });
    };

    const touch = (field) => () => setTouched(prev => ({ ...prev, [field]: true }));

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
        setFormError('');
        setServerErrors({});
        setTouched({ firstName: true, lastName: true, phone: true });

        if (Object.values(errors).some(Boolean)) {
            setFormError('Corregí los errores antes de continuar.');
            return;
        }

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
            const { fieldErrors, message, status } = parseApiError(err, 'Error al guardar el paciente');
            if (isEdit && status === 404) {
                await onSaved();
                onHide();
            } else if (isForbiddenError(err)) {
                setFormError(PERMISSION_DENIED_MESSAGE);
            } else if (status === 400 && fieldErrors && Object.keys(fieldErrors).length > 0) {
                setServerErrors(fieldErrors);
                setFormError('Corregí los errores indicados.');
            } else {
                setFormError(message);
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
                            <TextField
                                id="patient-first-name"
                                label="Nombre"
                                placeholder="Nombre del paciente"
                                value={values.firstName}
                                maxLength={NAME_MAX}
                                onChange={setField('firstName')}
                                onBlur={touch('firstName')}
                                error={visibleError('firstName')}
                                serverError={serverErrors.firstName}
                            />
                        </Col>
                        <Col md={6}>
                            <TextField
                                id="patient-last-name"
                                label="Apellido"
                                placeholder="Apellido del paciente"
                                value={values.lastName}
                                maxLength={NAME_MAX}
                                onChange={setField('lastName')}
                                onBlur={touch('lastName')}
                                error={visibleError('lastName')}
                                serverError={serverErrors.lastName}
                            />
                        </Col>
                        <Col md={6}>
                            <TextField
                                id="patient-phone"
                                label="Teléfono"
                                type="tel"
                                placeholder="Número de teléfono"
                                value={values.phone}
                                maxLength={20}
                                onChange={setField('phone')}
                                onBlur={touch('phone')}
                                error={visibleError('phone')}
                                serverError={serverErrors.phone}
                                hint="Con código de área, por ejemplo 11-4455-1023."
                            />
                        </Col>
                        <Col md={6}>
                            <Form.Group controlId="patient-status">
                                <Form.Label>Estado</Form.Label>
                                <Form.Select value={values.status} onChange={setField('status')}>
                                    {statusOptions.map(status => (
                                        <option key={status} value={status}>{statusLabel(status)}</option>
                                    ))}
                                </Form.Select>
                                {serverErrors.status && <FieldError>{serverErrors.status}</FieldError>}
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

                    {formError && (
                        <Alert variant="danger" className="d-flex align-items-center mt-3">
                            <FaExclamationCircle className="me-2 flex-shrink-0" />
                            <div style={{ whiteSpace: 'pre-line' }}>{formError}</div>
                        </Alert>
                    )}
                </Form>
            </Modal.Body>
            <Modal.Footer>
                <Button variant="secondary" onClick={onHide} disabled={saving}>
                    Cancelar
                </Button>
                <Button variant="primary" onClick={handleSave} disabled={saving || hasVisibleErrors}>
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
