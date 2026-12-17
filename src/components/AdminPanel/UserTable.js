import React from 'react';
import { Table } from 'react-bootstrap';
import { FaEdit, FaTrash, FaUserPlus } from 'react-icons/fa';
import TableActionButton from './TableActionButton';
import { canAssignSpecialty, UserEmail, UserSpecialty } from './UserDetails';

const UserTable = ({ users, currentUserId, actions }) => (
    <div className="users-table">
        <Table responsive hover className="reports-table">
            <thead>
                <tr>
                    <th>Nombre</th>
                    <th>Email</th>
                    <th>Teléfono</th>
                    <th>Especialidad</th>
                    <th>Acciones</th>
                </tr>
            </thead>
            <tbody>
                {users.map(user => (
                    <tr key={user.id}>
                        <td>{user.name}</td>
                        <td><UserEmail email={user.email} /></td>
                        <td>{user.phone}</td>
                        <td><UserSpecialty user={user} /></td>
                        <td>
                            <div className="report-actions">
                                <TableActionButton
                                    tooltip="Editar usuario"
                                    variant="outline-secondary"
                                    onClick={() => actions.onEdit(user)}
                                >
                                    <FaEdit />
                                </TableActionButton>
                                {canAssignSpecialty(user) && (
                                    <TableActionButton
                                        tooltip="Asignar especialidad"
                                        variant="outline-secondary"
                                        onClick={() => actions.onAssign(user)}
                                    >
                                        <FaUserPlus />
                                    </TableActionButton>
                                )}
                                {user.id !== currentUserId && (
                                    <TableActionButton
                                        tooltip="Eliminar usuario"
                                        variant="outline-danger"
                                        onClick={() => actions.onDelete(user)}
                                    >
                                        <FaTrash />
                                    </TableActionButton>
                                )}
                            </div>
                        </td>
                    </tr>
                ))}
            </tbody>
        </Table>
    </div>
);

export default UserTable;
