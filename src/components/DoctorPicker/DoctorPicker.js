import React from 'react';
import { Col, Form, InputGroup, Row } from 'react-bootstrap';
import './DoctorPicker.css';
import SpecialtyBadge from '../SpecialtyBadge/SpecialtyBadge';

const DoctorPicker = ({
    doctors,
    selectedIds,
    onToggle,
    excludeIds = [],
    searchTerm,
    onSearchChange,
    specialty,
    onSpecialtyChange,
    specialties,
    emptyText = 'No hay terapeutas disponibles',
}) => {
    const available = doctors.filter(doctor => !excludeIds.includes(doctor.id));
    const count = selectedIds.length;

    return (
        <div className="doctor-picker">
            <Row className="g-2 mb-3">
                <Col sm={6}>
                    <InputGroup className="doctor-picker-field">
                        <InputGroup.Text>
                            <i className="bi bi-search"></i>
                        </InputGroup.Text>
                        <Form.Control
                            type="text"
                            placeholder="Buscar terapeuta por nombre..."
                            aria-label="Buscar terapeuta por nombre"
                            value={searchTerm}
                            onChange={e => onSearchChange(e.target.value)}
                        />
                    </InputGroup>
                </Col>
                <Col sm={6}>
                    <Form.Select
                        className="doctor-picker-field"
                        aria-label="Filtrar por especialidad"
                        value={specialty}
                        onChange={e => onSpecialtyChange(e.target.value)}
                    >
                        <option value="">Todas las especialidades</option>
                        {specialties.map(s => (
                            <option key={s.id} value={s.name}>
                                {s.name}
                            </option>
                        ))}
                    </Form.Select>
                </Col>
            </Row>

            {available.length === 0 ? (
                <p className="text-center text-muted my-3">{emptyText}</p>
            ) : (
                <ul className="doctor-picker-list">
                    {available.map(doctor => {
                        const selected = selectedIds.includes(doctor.id);
                        return (
                            <li key={doctor.id}>
                                <label className={`doctor-picker-item ${selected ? 'selected' : ''}`}>
                                    <Form.Check.Input
                                        type="checkbox"
                                        checked={selected}
                                        onChange={() => onToggle(doctor.id)}
                                    />
                                    <span className="doctor-picker-name">{doctor.name}</span>
                                    {doctor.specialty ? (
                                        <SpecialtyBadge name={doctor.specialty} />
                                    ) : (
                                        <span className="doctor-picker-no-specialty">Sin especialidad</span>
                                    )}
                                </label>
                            </li>
                        );
                    })}
                </ul>
            )}

            {count > 0 && (
                <p className="doctor-picker-count" aria-live="polite">
                    {count} terapeuta{count > 1 ? 's' : ''} seleccionado{count > 1 ? 's' : ''}
                </p>
            )}
        </div>
    );
};

export default DoctorPicker;
