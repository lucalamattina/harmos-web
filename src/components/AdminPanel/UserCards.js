import React from 'react';
import { Button } from 'react-bootstrap';
import { FaEdit, FaTrash, FaUserPlus } from 'react-icons/fa';

const CardRow = ({ label, children }) => (
    <div className="mobile-card-row">
        <span className="mobile-card-label">{label}</span>
        <span className="mobile-card-value">{children}</span>
    </div>
);

const UserCards = ({ users, actions }) => (
    <div className="users-mobile-cards">
        {users.map(user => (
            <div key={user.id} className="user-mobile-card">
                <h6>{user.name}</h6>
                <CardRow label="Email:">{user.email}</CardRow>
                <CardRow label="Teléfono:">{user.phone}</CardRow>
                <CardRow label="Especialidad:">{user.specialty || 'Ninguna'}</CardRow>
                <div className="mobile-card-actions">
                    <Button variant="outline-warning" size="sm" onClick={() => actions.onEdit(user)} title="Editar usuario">
                        <FaEdit />
                    </Button>
                    <Button variant="outline-success" size="sm" onClick={() => actions.onAssign(user)} title="Asignar especialidad">
                        <FaUserPlus />
                    </Button>
                    <Button variant="outline-danger" size="sm" onClick={() => actions.onDelete(user)} title="Eliminar usuario">
                        <FaTrash />
                    </Button>
                </div>
            </div>
        ))}
    </div>
);

export default UserCards;
