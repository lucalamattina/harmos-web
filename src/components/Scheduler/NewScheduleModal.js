import React from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Alert, Button, Col, Form, InputGroup, Modal, Row, Spinner } from 'react-bootstrap';
import SearchResults, { SelectedName, doctorLabel, patientName } from './SearchResults';

const withTime = (date, time) => {
    const [hours, minutes] = time.split(':').map(Number);
    const updated = new Date(date);
    updated.setHours(hours, minutes, 0, 0);
    return updated;
};

const PersonField = ({ label, placeholder, search, selectedName, getLabel, onType, onSelect }) => (
    <Form.Group className="mb-3">
        <Form.Label>{label}</Form.Label>
        <InputGroup>
            <Form.Control
                type="text"
                placeholder={placeholder}
                value={search.term}
                onChange={e => {
                    search.setTerm(e.target.value);
                    onType();
                }}
            />
            {search.isSearching && <InputGroup.Text><Spinner animation="border" size="sm" /></InputGroup.Text>}
        </InputGroup>
        <SearchResults results={search.results} getLabel={getLabel} onSelect={onSelect} />
        {selectedName && <SelectedName>{selectedName}</SelectedName>}
    </Form.Group>
);

const TimeField = ({ label, value, onChange }) => (
    <Form.Group className="mb-3">
        <Form.Label>{label}</Form.Label>
        <Form.Control
            type="time"
            value={value ? format(value, 'HH:mm') : ''}
            onChange={e => {
                if (!value || !e.target.value) return;
                onChange(withTime(value, e.target.value));
            }}
        />
    </Form.Group>
);

const NewScheduleModal = ({ form }) => {
    const { values, setValue, doctorSearch, patientSearch } = form;

    const selectDoctor = (doctor) => {
        setValue('doctor', doctor);
        doctorSearch.setTerm(doctor.name);
        doctorSearch.clearResults();
    };

    const selectPatient = (patient) => {
        setValue('patient', patient);
        patientSearch.setTerm(patientName(patient));
        patientSearch.clearResults();
    };

    return (
        <Modal show={form.show} onHide={form.close}>
            <Modal.Header closeButton>
                <Modal.Title>Nuevo horario</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <Form>
                    {form.error && <Alert variant="danger">{form.error}</Alert>}
                    <PersonField
                        label="Terapeuta"
                        placeholder="Buscar terapeuta por nombre..."
                        search={doctorSearch}
                        selectedName={values.doctor?.name}
                        getLabel={doctorLabel}
                        onType={() => setValue('doctor', null)}
                        onSelect={selectDoctor}
                    />
                    <PersonField
                        label="Paciente"
                        placeholder="Buscar paciente por nombre..."
                        search={patientSearch}
                        selectedName={values.patient && patientName(values.patient)}
                        getLabel={patientName}
                        onType={() => setValue('patient', null)}
                        onSelect={selectPatient}
                    />
                    {values.start && (
                        <Alert variant="info" className="mb-3">
                            {`Día: ${format(values.start, 'eeee', { locale: es }).replace(/^\w/, (c) => c.toUpperCase())}`}
                        </Alert>
                    )}
                    <Row>
                        <Col>
                            <TimeField label="Hora inicio" value={values.start} onChange={(start) => setValue('start', start)} />
                        </Col>
                        <Col>
                            <TimeField label="Hora fin" value={values.end} onChange={(end) => setValue('end', end)} />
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
