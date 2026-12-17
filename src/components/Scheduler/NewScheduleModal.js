import React from 'react';
import { Alert, Button, Col, Form, Modal, Row, Spinner } from 'react-bootstrap';
import { DoctorNameFilter, PatientNameFilter } from '../NameFilter/PersonFilters';
import { patientName } from '../NameFilter/SearchResults';
import { WORK_DAYS } from './scheduleEvents';

const TimeField = ({ id, label, value, onChange }) => (
    <Form.Group className="mb-3" controlId={id}>
        <Form.Label>{label}</Form.Label>
        <Form.Control type="time" value={value} onChange={(e) => onChange(e.target.value)} />
    </Form.Group>
);

const NewScheduleModal = ({ form }) => {
    const { values, setValue, doctorSearch, patientSearch } = form;

    return (
        <Modal show={form.show} onHide={form.close}>
            <Modal.Header closeButton>
                <Modal.Title>Nuevo horario</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <Form>
                    {form.error && <Alert variant="danger">{form.error}</Alert>}
                    <div className="mb-3">
                        <DoctorNameFilter
                            placeholder="Buscar terapeuta por nombre..."
                            search={doctorSearch}
                            onSelect={(doctor) => setValue('doctor', doctor)}
                            chip={values.doctor && {
                                label: values.doctor.name,
                                removeLabel: 'Quitar terapeuta',
                                onRemove: () => setValue('doctor', null),
                            }}
                        />
                    </div>
                    <div className="mb-3">
                        <PatientNameFilter
                            placeholder="Buscar paciente por nombre..."
                            search={patientSearch}
                            onSelect={(patient) => setValue('patient', patient)}
                            chip={values.patient && {
                                label: patientName(values.patient),
                                removeLabel: 'Quitar paciente',
                                onRemove: () => setValue('patient', null),
                            }}
                        />
                    </div>
                    <Form.Group className="mb-3" controlId="new-schedule-day">
                        <Form.Label>Día</Form.Label>
                        <Form.Select value={values.dayOfWeek} onChange={(e) => setValue('dayOfWeek', e.target.value)}>
                            <option value="" disabled>Elegí un día</option>
                            {WORK_DAYS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                        </Form.Select>
                    </Form.Group>
                    <Row>
                        <Col>
                            <TimeField id="new-schedule-start" label="Hora inicio" value={values.startTime} onChange={(time) => setValue('startTime', time)} />
                        </Col>
                        <Col>
                            <TimeField id="new-schedule-end" label="Hora fin" value={values.endTime} onChange={(time) => setValue('endTime', time)} />
                        </Col>
                    </Row>
                </Form>
            </Modal.Body>
            <Modal.Footer>
                <Button variant="secondary" onClick={form.close}>
                    Cerrar
                </Button>
                <Button variant="primary" onClick={form.save} disabled={form.isSaving}>
                    {form.isSaving ? <><Spinner as="span" animation="border" size="sm" className="me-2" />Guardando...</> : 'Guardar'}
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default NewScheduleModal;
