import React from 'react';

const CARD_LABELS = [
    { value: 'doctor', label: 'Terapeuta' },
    { value: 'patient', label: 'Paciente' },
];

const CardLabelSwitch = ({ value, onChange }) => (
    <div className="card-label-switch" role="group" aria-label="Nombre que se muestra en cada turno">
        <span className="card-label-switch-caption">Mostrar:</span>
        {CARD_LABELS.map((option) => (
            <button
                key={option.value}
                type="button"
                className={value === option.value ? 'active' : ''}
                aria-pressed={value === option.value}
                onClick={() => onChange(option.value)}
            >
                {option.label}
            </button>
        ))}
    </div>
);

export default CardLabelSwitch;
