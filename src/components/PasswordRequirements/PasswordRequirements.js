import React from 'react';
import { FaCheckCircle, FaRegCircle, FaTimesCircle } from 'react-icons/fa';
import { PASSWORD_REQUIREMENTS } from '../../utils/validators';
import './PasswordRequirements.css';

const PasswordRequirements = ({ id, password, showMissing }) => (
    <ul id={id} aria-label="Requisitos de contraseña" className="password-requirements">
        {PASSWORD_REQUIREMENTS.map(({ label, test }) => {
            const met = test(password);
            const missing = showMissing && !met;
            const Icon = met ? FaCheckCircle : missing ? FaTimesCircle : FaRegCircle;
            return (
                <li key={label} className={met ? 'met' : missing ? 'missing' : ''} role={missing ? 'alert' : undefined}>
                    <Icon aria-hidden="true" />
                    {label}
                </li>
            );
        })}
    </ul>
);

export default PasswordRequirements;
