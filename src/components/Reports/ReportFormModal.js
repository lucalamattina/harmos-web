import React, { useEffect, useState } from 'react';
import { Button, Col, Form, Modal, Row, Spinner } from 'react-bootstrap';
import api from '../../api/api';
import { useValidatedForm } from '../../hooks/useValidatedForm';
import { showSaveError } from '../../utils/showSaveError';
import { ALLOWED_DOCUMENT_TYPES, validateFile as validateFileAgainstAllowlist } from '../../utils/uploadValidation';
import { required, textValidator } from '../../utils/validators';
import FormError from '../FormError/FormError';
import FieldError from '../ValidatedField/FieldError';
import ValidatedField from '../ValidatedField/ValidatedField';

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
const EMPTY_VALUES = { title: '', patientId: '', specialtyId: '', file: null };

const validateFile = (file, required) => {
    if (!file) return required ? 'Seleccioná un archivo.' : '';
    const mismatch = validateFileAgainstAllowlist(file, REPORT_FILE_ALLOWLIST);
    if (mismatch) return mismatch;
    if (file.size > REPORT_MAX_SIZE_BYTES) return 'El archivo no puede exceder 25MB.';
    return '';
};

const reportValidators = (isEdit) => ({
    title: textValidator({ name: 'El título', min: 3, max: TITLE_MAX }),
    patientId: required('Seleccioná un paciente.'),
    specialtyId: required('Seleccioná una especialidad.'),
    file: (file) => validateFile(file, !isEdit),
});

const ReportFormModal = ({ show, report, isAdmin, ownSpecialty, patients, specialties, onSaved, onNotFound, onHide }) => {
    const isEdit = Boolean(report?.id);
    const form = useValidatedForm(EMPTY_VALUES, reportValidators(isEdit));
    const { values, setValues, clearErrors, changeField, formError, setFormError, fieldProps } = form;
    const [saving, setSaving] = useState(false);

    const ownSpecialtyId = ownSpecialty?.id || '';

    useEffect(() => {
        if (!show) return;
        setValues(report ? {
            title: report.title || '',
            patientId: report.patient?.id || '',
            specialtyId: report.specialty?.id || '',
            file: null,
        } : { ...EMPTY_VALUES, specialtyId: isAdmin ? '' : ownSpecialtyId });
        clearErrors();
    }, [show, report, isAdmin, ownSpecialtyId, setValues, clearErrors]);

    const fieldError = (field) => fieldProps(field).error;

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
        if (!form.validateAll()) return;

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
            if (isEdit && error.response?.status === 404) {
                onHide();
                onNotFound();
            } else {
                showSaveError(form, error, 'Error al guardar el informe');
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
                            <ValidatedField
                                controlId="report-title"
                                label="Título"
                                type="text"
                                placeholder="Título del informe"
                                maxLength={TITLE_MAX}
                                {...fieldProps('title')}
                            />
                        </Col>
                        <Col md={6}>
                            <Form.Group className="mb-3" controlId="report-patient">
                                <Form.Label>Paciente</Form.Label>
                                <Form.Select
                                    value={values.patientId}
                                    onChange={fieldProps('patientId').onChange}
                                    onBlur={fieldProps('patientId').onBlur}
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
                                        onChange={fieldProps('specialtyId').onChange}
                                        onBlur={fieldProps('specialtyId').onBlur}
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
                                    onChange={(e) => changeField('file', e.target.files[0])}
                                    onBlur={fieldProps('file').onBlur}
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

                    {formError && <FormError>{formError}</FormError>}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={saving}>
                        Cancelar
                    </Button>
                    <Button variant="primary" type="submit" disabled={saving || form.isBlocked}>
                        {saving ? <><Spinner as="span" animation="border" size="sm" className="me-2" />Guardando...</> : 'Guardar'}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default ReportFormModal;
