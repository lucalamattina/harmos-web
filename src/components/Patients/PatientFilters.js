import React from 'react';
import { Form, InputGroup } from 'react-bootstrap';
import { FilterField } from '../FilterCard/FilterCard';
import { MineChipField, MineLink } from '../MineFilter/MineFilter';
import { statusLabel } from './patientStatus';

const PatientFilters = ({ filters, onChange, showMineChip, canFilterMine, onShowMine, mineChipProps, specialties, statuses }) => (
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
            <Form.Group>
                <div className="d-flex justify-content-between align-items-baseline">
                    <Form.Label>Terapeuta</Form.Label>
                    {!showMineChip && canFilterMine && (
                        <MineLink onClick={onShowMine} />
                    )}
                </div>
                <InputGroup>
                    <InputGroup.Text>
                        <i className="bi bi-person"></i>
                    </InputGroup.Text>
                    {showMineChip ? (
                        <MineChipField {...mineChipProps} />
                    ) : (
                        <Form.Control
                            type="text"
                            placeholder="Filtrar por nombre de terapeuta..."
                            value={filters.doctor}
                            onChange={(e) => onChange('doctor', e.target.value)}
                        />
                    )}
                </InputGroup>
            </Form.Group>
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
