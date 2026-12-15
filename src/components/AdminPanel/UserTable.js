import React from 'react';
import { Table } from 'react-bootstrap';
import { FaEdit, FaTrash, FaUserPlus } from 'react-icons/fa';
import TableActionButton from './TableActionButton';

const UserTable = ({ users, actions }) => (
    <Table striped bordered hover>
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
                    <td>{user.email}</td>
                    <td>{user.phone}</td>
                    <td>{user.specialty || 'Ninguna'}</td>
                    <td>
                        <TableActionButton
                            tooltip="Editar usuario"
                            variant="outline-warning"
                            className="me-2"
                            onClick={() => actions.onEdit(user)}
                        >
                            <FaEdit />
                        </TableActionButton>
                        <TableActionButton
                            tooltip="Asignar especialidad"
                            variant="outline-success"
                            className="me-2"
                            onClick={() => actions.onAssign(user)}
                        >
                            <FaUserPlus />
                        </TableActionButton>
                        <TableActionButton
                            tooltip="Eliminar usuario"
                            variant="outline-danger"
                            onClick={() => actions.onDelete(user)}
                        >
                            <FaTrash />
                        </TableActionButton>
                    </td>
                </tr>
            ))}
        </tbody>
    </Table>
);

export default UserTable;
