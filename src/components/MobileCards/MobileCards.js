import React from 'react';
import { Dropdown } from 'react-bootstrap';
import { FaEdit, FaEllipsisH, FaTrash } from 'react-icons/fa';
import './MobileCards.css';

export const MobileCardList = ({ children, emptyText }) => {
    const items = React.Children.toArray(children);
    if (items.length === 0) {
        return <p className="text-center text-muted my-3">{emptyText}</p>;
    }
    return <ul className="mobile-card-list">{items}</ul>;
};

export const MobileCard = ({ onOpen, openLabel, children }) => {
    const handleKeyDown = (e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onOpen();
        }
    };
    return (
        <li
            className="mobile-row-card"
            role="button"
            tabIndex={0}
            aria-label={openLabel}
            onClick={onOpen}
            onKeyDown={handleKeyDown}
        >
            {children}
        </li>
    );
};

export const MobileCardActions = ({ children }) => (
    <div className="mobile-card-actions-row" onClick={(e) => e.stopPropagation()}>
        {children}
    </div>
);

export const MoreActionsMenu = ({ label, onEdit, onDelete }) => {
    if (!onEdit && !onDelete) return null;
    return (
        <Dropdown align="end" className="more-actions-menu">
            <Dropdown.Toggle variant="outline-secondary" className="more-actions-toggle" aria-label={label}>
                <FaEllipsisH />
            </Dropdown.Toggle>
            <Dropdown.Menu>
                {onEdit && (
                    <Dropdown.Item as="button" onClick={onEdit}>
                        <FaEdit className="me-2 text-secondary" />
                        Editar
                    </Dropdown.Item>
                )}
                {onDelete && (
                    <Dropdown.Item as="button" className="text-danger" onClick={onDelete}>
                        <FaTrash className="me-2" />
                        Eliminar
                    </Dropdown.Item>
                )}
            </Dropdown.Menu>
        </Dropdown>
    );
};
