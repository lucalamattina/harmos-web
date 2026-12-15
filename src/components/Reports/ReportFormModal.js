import React, { useEffect, useState } from 'react';
import { Alert, Button, Col, Form, Modal, Row, Spinner } from 'react-bootstrap';
import { FaExclamationCircle } from 'react-icons/fa';
import api from '../../api/api';
import { parseApiError } from '../../utils/apiErrors';
import { ALLOWED_DOCUMENT_TYPES, validateFile as validateFileAgainstAllowlist } from '../../utils/uploadValidation';

// Reports accept documents plus a subset of images; extension and MIME must both match.
const REPORT_FILE_ALLOWLIST = {
    ...ALLOWED_DOCUMENT_TYPES,
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
};
const REPORT_ACCEPT_ATTR = Object.keys(REPORT_FILE_ALLOWLIST).map(e => '.' + e).join(',');
const REPORT_MAX_SIZE_BYTES = 25 * 1024 * 1024;
const TITLE_MAX = 255;
const FIELDS = ['title', 'patientId', 'specialtyId', 'file'];

const validateTitle = (value) => {
    if (!value || value.trim().length === 0) return 'El título es obligatorio.';
    if (value.trim().length < 3) return 'El título debe tener al menos 3 caracteres.';
    if (value.length > TITLE_MAX) return `El título no puede exceder ${TITLE_MAX} caracteres.`;
    return '';
};

const validateFile = (file, required) => {
    if (!file) return required ? 'Seleccioná un archivo.' : '';
    const mismatch = validateFileAgainstAllowlist(file, REPORT_FILE_ALLOWLIST);
    if (mismatch) return mismatch;
    if (file.size > REPORT_MAX_SIZE_BYTES) return 'El archivo no puede exceder 25MB.';
    return '';
};

const validate = (values, isEdit) => ({
    title: validateTitle(values.title),
    patientId: values.patientId ? '' : 'Seleccioná un paciente.',
    specialtyId: values.specialtyId ? '' : 'Seleccioná una especialidad.',
    file: validateFile(values.file, !isEdit),
});

const FieldError = ({ children }) => (
    <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
        <FaExclamationCircle className="me-1" /> {children}
    </div>
);

const ReportFormModal = ({ show, report, isAdmin, ownSpecialty, patients, specialties, onSaved, onNotFound, onHide }) => {
    const isEdit = Boolean(report?.id);
    const [values, setValues] = useState({ title: '', patientId: '', specialtyId: '', file: null });
    const [touched, setTouched] = useState({});
    const [serverErrors, setServerErrors] = useState({});
    const [formError, setFormError] = useState('');
    const [saving, setSaving] = useState(false);

    const ownSpecialtyId = ownSpecialty?.id || '';

    useEffect(() => {
        if (!show) return;
        setValues(report ? {
            title: report.title || '',
            patientId: report.patient?.id || '',
            specialtyId: report.specialty?.id || '',
            file: null,
        } : {
            title: '',
            patientId: '',
            specialtyId: isAdmin ? '' : ownSpecialtyId,
            file: null,
        });
        setTouched({});
        setServerErrors({});
        setFormError('');
    }, [show, report, isAdmin, ownSpecialtyId]);

    const errors = validate(values, isEdit);
    const fieldError = (field) => serverErrors[field] || (touched[field] ? errors[field] : '');
    const hasVisibleErrors = FIELDS.some(fieldError);

    const setField = (field, value) => {
        setValues(prev => ({ ...prev, [field]: value }));
        setFormError('');
        setServerErrors(prev => {
            const { [field]: _removed, ...rest } = prev;
            return rest;
        });
    };

    const touch = (field) => () => setTouched(prev => ({ ...prev, [field]: true }));

    const buildFormData = () => {
        const formData = new FormData();
        if (!isEdit || values.title !== report.title) formData.append('title', values.title);
        if (!isEdit || String(values.patientId) !== String(report.patient?.id)) formData.append('patientId', values.patientId);
        if (!isEdit || String(values.specialtyId) !== String(report.specialty?.id)) formData.append('specialtyId', values.specialtyId);
        if (values.file) formData.append('file', values.file);
        return formData;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError('');
        setServerErrors({});
        setTouched({ title: true, patientId: true, specialtyId: true, file: true });

        if (Object.values(errors).some(Boolean)) {
            setFormError('Corregí los errores antes de continuar.');
            return;
        }

        const formData = buildFormData();
        if (isEdit && formData.entries().next().done) {
            setFormError('Modificá al menos un campo para actualizar el informe.');
            return;
        }

        setSaving(true);
        try {
            const config = { headers: { 'Content-Type': 'multipart/form-data' } };
            if (isEdit) {
                await api.put(`/api/reports/${report.id}`, formData, config);
            } else {
                await api.post('/api/reports', formData, config);
            }
            onSaved();
            onHide();
        } catch (error) {
            console.error('Error al guardar el informe:', error);
            const { fieldErrors, message, status } = parseApiError(error, 'Error al guardar el informe');
            if (status === 403) {
                setFormError('No tenés permiso para realizar esta acción');
            } else if (isEdit && status === 404) {
                onHide();
                onNotFound();
            } else if (status === 400 && fieldErrors && Object.keys(fieldErrors).length > 0) {
                const mapped = FIELDS.some(field => fieldErrors[field]) || Boolean(fieldErrors.doctorId);
                setServerErrors(fieldErrors);
                setFormError(mapped ? 'Corregí los errores antes de continuar.' : message);
            } else {
                setFormError(message);
            }
        } finally {
            setSaving(false);
        }
    };

    const readOnlySpecialty = isEdit ? report.specialty?.name : ownSpecialty?.name;
    const currentFile = isEdit && !values.file ? report.file?.filename : null;

    return (
        <Modal show={show} onHide={saving ? undefined : onHide} size="lg">
            <Modal.Header closeButton>
                <Modal.Title>{isEdit ? 'Editar informe' : 'Nuevo informe'}</Modal.Title>
            </Modal.Header>
            <Form onSubmit={handleSubmit}>
                <Modal.Body>
                    <Row>
                        <Col md={12}>
                            <Form.Group className="mb-3" controlId="report-title">
                                <Form.Label>Título</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Título del informe"
                                    value={values.title}
                                    maxLength={TITLE_MAX}
                                    onChange={(e) => setField('title', e.target.value)}
                                    onBlur={touch('title')}
                                    className={fieldError('title') ? 'error-input' : ''}
                                />
                                <div className="d-flex justify-content-between gap-2">
                                    <div>{fieldError('title') && <FieldError>{fieldError('title')}</FieldError>}</div>
                                    <Form.Text className="text-muted text-nowrap">
                                        {values.title.length}/{TITLE_MAX} caracteres
                                    </Form.Text>
                                </div>
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group className="mb-3" controlId="report-patient">
                                <Form.Label>Paciente</Form.Label>
                                <Form.Select
                                    value={values.patientId}
                                    onChange={(e) => setField('patientId', e.target.value)}
                                    onBlur={touch('patientId')}
                                    className={fieldError('patientId') ? 'error-input' : ''}
                                >
                                    <option value="">Seleccionar paciente</option>
                                    {patients.map(patient => (
                                        <option key={patient.id} value={patient.id}>
                                            {`${patient.firstName} ${patient.lastName}`}
                                        </option>
                                    ))}
                                </Form.Select>
                                {fieldError('patientId') && <FieldError>{fieldError('patientId')}</FieldError>}
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group className="mb-3" controlId="report-specialty">
                                <Form.Label>Especialidad</Form.Label>
                                {!isAdmin ? (
                                    <Form.Control plaintext readOnly value={readOnlySpecialty || ''} />
                                ) : (
                                    <Form.Select
                                        value={values.specialtyId}
                                        onChange={(e) => setField('specialtyId', e.target.value)}
                                        onBlur={touch('specialtyId')}
                                        className={fieldError('specialtyId') ? 'error-input' : ''}
                                    >
                                        <option value="">Seleccionar especialidad</option>
                                        {specialties.map(specialty => (
                                            <option key={specialty.id} value={specialty.id}>{specialty.name}</option>
                                        ))}
                                    </Form.Select>
                                )}
                                {fieldError('specialtyId') && <FieldError>{fieldError('specialtyId')}</FieldError>}
                            </Form.Group>
                        </Col>
                        <Col md={12}>
                            <Form.Group className="mb-3" controlId="report-file">
                                <Form.Label data-optional={isEdit || undefined}>{isEdit ? 'Archivo (opcional)' : 'Archivo'}</Form.Label>
                                <Form.Control
                                    type="file"
                                    onChange={(e) => setField('file', e.target.files[0])}
                                    onBlur={touch('file')}
                                    accept={REPORT_ACCEPT_ATTR}
                                    className={fieldError('file') ? 'error-input' : ''}
                                />
                                {fieldError('file') && <FieldError>{fieldError('file')}</FieldError>}
                                <Form.Text className="text-muted">
                                    Formatos permitidos: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, TXT, JPG, PNG. Máximo 25MB.
                                    {values.file && (
                                        <><br />Archivo seleccionado: {values.file.name} ({(values.file.size / 1024 / 1024).toFixed(2)} MB)</>
                                    )}
                                    {currentFile && <><br />Archivo actual: {currentFile}</>}
                                </Form.Text>
                            </Form.Group>
                        </Col>
                    </Row>

                    {formError && (
                        <Alert variant="danger" className="d-flex align-items-center">
                            <FaExclamationCircle className="me-2" />
                            <div style={{ whiteSpace: 'pre-line' }}>{formError}</div>
                        </Alert>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={saving}>
                        Cancelar
                    </Button>
                    <Button variant="primary" type="submit" disabled={saving || hasVisibleErrors}>
                        {saving ? <><Spinner as="span" animation="border" size="sm" className="me-2" />Guardando...</> : 'Guardar'}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default ReportFormModal;
