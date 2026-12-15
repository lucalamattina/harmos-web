import React from 'react';
import { Form, InputGroup } from 'react-bootstrap';
import { FilterField } from '../FilterCard/FilterCard';

const TextFilter = ({ controlId, label, icon, placeholder, value, onChange }) => (
    <FilterField md={6} lg={4}>
        <Form.Group controlId={controlId}>
            <Form.Label>{label}</Form.Label>
            <InputGroup>
                <InputGroup.Text>
                    <i className={`bi ${icon}`}></i>
                </InputGroup.Text>
                <Form.Control
                    type="text"
                    placeholder={placeholder}
                    value={value}
                    onChange={e => onChange(e.target.value)}
                />
            </InputGroup>
        </Form.Group>
    </FilterField>
);

const UserFilters = ({ filters, setFilter, specialties }) => (
    <>
        <TextFilter
            controlId="admin-filter-name"
            label="Buscar por nombre"
            icon="bi-search"
            placeholder="Buscar usuario por nombre..."
            value={filters.name}
            onChange={(value) => setFilter('name', value)}
        />
        <TextFilter
            controlId="admin-filter-email"
            label="Email"
            icon="bi-envelope"
            placeholder="Buscar por email..."
            value={filters.email}
            onChange={(value) => setFilter('email', value)}
        />
        <FilterField md={6} lg={4}>
            <Form.Group controlId="admin-filter-specialty">
                <Form.Label>Especialidad</Form.Label>
                <Form.Select value={filters.specialty} onChange={e => setFilter('specialty', e.target.value)}>
                    <option value="">Todas las especialidades</option>
                    {specialties.map(spec => (
                        <option key={spec.id} value={spec.name}>{spec.name}</option>
                    ))}
                </Form.Select>
            </Form.Group>
        </FilterField>
    </>
);

export default UserFilters;
