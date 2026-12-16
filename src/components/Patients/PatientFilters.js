import React from 'react';
import { Form, InputGroup } from 'react-bootstrap';
import { FilterField } from '../FilterCard/FilterCard';
import { DoctorNameFilter } from '../NameFilter/PersonFilters';
import { statusLabel } from './patientStatus';

const PatientFilters = ({ filters, onChange, doctorSearch, therapistChip, onShowMine, specialties, statuses }) => (
    <>
        <FilterField>
            <Form.Group>
                <Form.Label>Buscar por nombre</Form.Label>
                <InputGroup>
                    <InputGroup.Text>
                        <i className="bi bi-search"></i>
                    </InputGroup.Text>
                    <Form.Control
                        type="text"
                        placeholder="Buscar paciente por nombre..."
                        value={filters.name}
                        onChange={(e) => onChange('name', e.target.value)}
                    />
                </InputGroup>
            </Form.Group>
        </FilterField>
        <FilterField>
            <DoctorNameFilter
                search={doctorSearch}
                onSelect={(doctor) => onChange('doctor', doctor)}
                chip={therapistChip}
                onShowMine={onShowMine}
            />
        </FilterField>
        <FilterField>
            <Form.Group>
                <Form.Label>Especialidad</Form.Label>
                <Form.Select
                    value={filters.specialty}
                    onChange={(e) => onChange('specialty', e.target.value)}
                >
                    <option value="">Todas las especialidades</option>
                    {specialties.map(specialty => (
                        <option key={specialty.id} value={specialty.name}>
                            {specialty.name}
                        </option>
                    ))}
                </Form.Select>
            </Form.Group>
        </FilterField>
        <FilterField>
            <Form.Group>
                <Form.Label>Estado</Form.Label>
                <Form.Select
                    value={filters.status}
                    onChange={(e) => onChange('status', e.target.value)}
                >
                    <option value="">Todos los estados</option>
                    {statuses.map(status => (
                        <option key={status} value={status}>
                            {statusLabel(status)}
                        </option>
                    ))}
                </Form.Select>
            </Form.Group>
        </FilterField>
    </>
);

export default PatientFilters;
