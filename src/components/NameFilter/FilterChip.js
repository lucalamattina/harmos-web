import React from 'react';
import { FaTimes } from 'react-icons/fa';
import './FilterChip.css';

export const FilterChip = ({ label, removeLabel, onRemove }) => (
    <span className="filter-chip">
        <span className="filter-chip-label">{label}</span>
        <button type="button" aria-label={removeLabel} onClick={onRemove}>
            <FaTimes />
        </button>
    </span>
);

export const FilterChipList = ({ chips }) => (
    <div className="filter-chip-list">
        {chips.map((chip) => <FilterChip key={chip.removeLabel} {...chip} />)}
    </div>
);
