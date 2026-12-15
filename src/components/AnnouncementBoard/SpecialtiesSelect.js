import React from 'react';
import { Form, InputGroup } from 'react-bootstrap';
import { containsText } from '../../utils/text';

const ALL_SPECIALTIES = 'Todas las especialidades';

const SpecialtyItem = ({ selected, onClick, children }) => (
    <div className={`specialty-item ${selected ? 'selected' : ''}`} onClick={onClick}>
        {children}
    </div>
);

const SpecialtiesSelect = ({ specialties, selected, onToggle, onChooseAll, open, onToggleOpen, searchTerm, onSearch }) => {
    const matches = specialties.filter(({ name }) => containsText(name, searchTerm));

    return (
        <div className="specialties-select-container">
            <div className="specialties-select-trigger" onClick={onToggleOpen}>
                <div className="selected-specialties">
                    {selected.length === 0 ? ALL_SPECIALTIES : selected.map(({ name }) => name).join(', ')}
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
                            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                        />
                    </InputGroup>

                    <div className="specialties-list">
                        {containsText(ALL_SPECIALTIES, searchTerm) && (
                            <SpecialtyItem selected={selected.length === 0} onClick={onChooseAll}>
                                {ALL_SPECIALTIES}
                            </SpecialtyItem>
                        )}
                        {matches.map((specialty) => (
                            <SpecialtyItem
                                key={specialty.id}
                                selected={selected.some(({ id }) => id === specialty.id)}
                                onClick={() => onToggle(specialty)}
                            >
                                {specialty.name}
                            </SpecialtyItem>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default SpecialtiesSelect;
