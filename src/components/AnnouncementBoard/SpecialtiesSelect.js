import React from 'react';
import { Form, InputGroup } from 'react-bootstrap';
import { containsText } from '../../utils/text';

const selectedNames = (specialties, selectedIds) =>
    selectedIds.map((id) => specialties.find((specialty) => specialty.id === id)?.name).filter(Boolean).join(', ');

const SpecialtiesSelect = ({ specialties, selectedIds, onToggle, open, onToggleOpen, searchTerm, onSearch }) => {
    const matches = specialties.filter(({ name }) => containsText(name, searchTerm));

    return (
        <div className="specialties-select-container">
            <div className="specialties-select-trigger" onClick={onToggleOpen}>
                <div className="selected-specialties">
                    {selectedIds.length === 0 ? 'Todas las especialidades' : selectedNames(specialties, selectedIds)}
                </div>
                <div className="specialties-arrow">{open ? '▲' : '▼'}</div>
            </div>

            {open && (
                <div className="specialties-dropdown">
                    <InputGroup className="mb-2">
                        <Form.Control
                            type="text"
                            placeholder="Buscar especialidad..."
                            value={searchTerm}
                            onChange={(e) => onSearch(e.target.value)}
                        />
                    </InputGroup>

                    <div className="specialties-list">
                        {matches.map(({ id, name }) => (
                            <div
                                key={id}
                                className={`specialty-item ${selectedIds.length === 0 ? 'selected' : ''}`}
                                onClick={() => onToggle(id)}
                            >
                                {name}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default SpecialtiesSelect;
