import React from 'react';
import { Button } from 'react-bootstrap';
import { FaEdit, FaTrash, FaUserPlus } from 'react-icons/fa';
import { canAssignSpecialty, UserEmail, UserSpecialty } from './UserDetails';

const CardRow = ({ label, children }) => (
    <div className="mobile-card-row">
        <span className="mobile-card-label">{label}</span>
        <span className="mobile-card-value">{children}</span>
    </div>
);

const UserCards = ({ users, currentUserId, actions }) => (
    <div className="users-mobile-cards">
        {users.map(user => (
            <div key={user.id} className="user-mobile-card">
                <h6>{user.name}</h6>
                <CardRow label="Email:"><UserEmail email={user.email} /></CardRow>
                <CardRow label="Teléfono:">{user.phone}</CardRow>
                <CardRow label="Especialidad:"><UserSpecialty user={user} /></CardRow>
                <div className="mobile-card-actions">
                    <Button variant="outline-secondary" size="sm" onClick={() => actions.onEdit(user)} title="Editar usuario">
                        <FaEdit />
                    </Button>
                    {canAssignSpecialty(user) && (
                        <Button variant="outline-secondary" size="sm" onClick={() => actions.onAssign(user)} title="Asignar especialidad">
                            <FaUserPlus />
                        </Button>
                    )}
                    {user.id !== currentUserId && (
                        <Button variant="outline-danger" size="sm" onClick={() => actions.onDelete(user)} title="Eliminar usuario">
                            <FaTrash />
                        </Button>
                    )}
                </div>
            </div>
        ))}
    </div>
);

export default UserCards;
