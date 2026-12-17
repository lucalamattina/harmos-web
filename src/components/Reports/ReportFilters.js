import React from 'react';
import { Form, InputGroup } from 'react-bootstrap';
import { FilterField } from '../FilterCard/FilterCard';
import { DoctorNameFilter, PatientNameFilter } from '../NameFilter/PersonFilters';

const ReportFilters = ({ filters, onChange, specialties, patientSearch, doctorSearch, chips, onShowMine }) => (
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
            <PatientNameFilter
                search={patientSearch}
                onSelect={(patient) => onChange('patient', patient)}
                chip={chips.patient}
            />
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
            <DoctorNameFilter
                label="Creado por"
                placeholder="Buscar por quién lo creó..."
                search={doctorSearch}
                onSelect={(doctor) => onChange('doctor', doctor)}
                chip={chips.doctor}
                onShowMine={onShowMine}
            />
        </FilterField>
    </>
);

export default ReportFilters;
