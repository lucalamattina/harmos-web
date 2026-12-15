import React from 'react';
import { Form, InputGroup } from 'react-bootstrap';
import { FilterField } from '../FilterCard/FilterCard';

const ReportFilters = ({ filters, onChange, patients, specialties, doctors }) => (
    <>
        <FilterField>
            <Form.Group>
                <Form.Label>Buscar por título</Form.Label>
                <InputGroup>
                    <InputGroup.Text>
                        <i className="bi bi-search"></i>
                    </InputGroup.Text>
                    <Form.Control
                        type="text"
                        placeholder="Buscar por título del informe..."
                        value={filters.title}
                        onChange={(e) => onChange('title', e.target.value)}
                    />
                </InputGroup>
            </Form.Group>
        </FilterField>
        <FilterField>
            <Form.Group>
                <Form.Label>Paciente</Form.Label>
                <Form.Select
                    value={filters.patientId}
                    onChange={(e) => onChange('patientId', e.target.value)}
                >
                    <option value="">Todos los pacientes</option>
                    {patients.map(patient => (
                        <option key={patient.id} value={patient.id}>
                            {`${patient.firstName} ${patient.lastName}`}
                        </option>
                    ))}
                </Form.Select>
            </Form.Group>
        </FilterField>
        <FilterField>
            <Form.Group>
                <Form.Label>Especialidad</Form.Label>
                <Form.Select
                    value={filters.specialtyId}
                    onChange={(e) => onChange('specialtyId', e.target.value)}
                >
                    <option value="">Todas las especialidades</option>
                    {specialties.map(specialty => (
                        <option key={specialty.id} value={specialty.id}>
                            {specialty.name}
                        </option>
                    ))}
                </Form.Select>
            </Form.Group>
        </FilterField>
        <FilterField>
            <Form.Group>
                <Form.Label>Terapeuta</Form.Label>
                <Form.Select
                    value={filters.doctorId}
                    onChange={(e) => onChange('doctorId', e.target.value)}
                >
                    <option value="">Todos los terapeutas</option>
                    {doctors.map(doctor => (
                        <option key={doctor.id} value={doctor.id}>
                            {doctor.name}
                        </option>
                    ))}
                </Form.Select>
            </Form.Group>
        </FilterField>
    </>
);

export default ReportFilters;
