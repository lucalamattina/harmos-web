import React from 'react';
import { FaTimes } from 'react-icons/fa';
import './MineFilter.css';

export const MineChip = ({ label, removeLabel, onRemove }) => (
    <span className="mine-chip">
        {label}
        <button type="button" aria-label={removeLabel} onClick={onRemove}>
            <FaTimes />
        </button>
    </span>
);

export const MineChipField = (props) => (
    <div className="form-control mine-chip-box">
        <MineChip {...props} />
    </div>
);

export const MineLink = ({ onClick }) => (
    <button type="button" className="mine-link" onClick={onClick}>
        Solo los míos
    </button>
);
