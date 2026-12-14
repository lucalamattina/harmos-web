import React from 'react';
import PropTypes from 'prop-types';
import { Button } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { FaHome } from 'react-icons/fa';
import './StatusPage.css';

const StatusPage = ({ icon: Icon, title, message, actions, children }) => {
    const navigate = useNavigate();
    const buttons = actions || [{ label: 'Volver al inicio', icon: FaHome, onClick: () => navigate('/') }];

    return (
        <div className="status-page">
            <div className="status-page-card">
                <div className="status-page-icon" aria-hidden="true">
                    <Icon />
                </div>
                <h1 className="status-page-title">{title}</h1>
                <p className="status-page-message">{message}</p>
                {children}
                <div className="status-page-actions">
                    {buttons.map(({ label, icon: ButtonIcon, onClick, disabled }, index) => (
                        <Button
                            key={label}
                            variant={index === 0 ? 'primary' : 'outline-secondary'}
                            onClick={onClick}
                            disabled={disabled}
                        >
                            {ButtonIcon && <ButtonIcon className="me-2" />}
                            {label}
                        </Button>
                    ))}
                </div>
            </div>
        </div>
    );
};

StatusPage.propTypes = {
    icon: PropTypes.elementType.isRequired,
    title: PropTypes.string.isRequired,
    message: PropTypes.node.isRequired,
    actions: PropTypes.arrayOf(PropTypes.shape({
        label: PropTypes.string.isRequired,
        icon: PropTypes.elementType,
        onClick: PropTypes.func.isRequired,
        disabled: PropTypes.bool,
    })),
    children: PropTypes.node,
};

export default StatusPage;
