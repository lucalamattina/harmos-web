import React from 'react';
import { Table } from 'react-bootstrap';
import { FaEdit, FaTrash } from 'react-icons/fa';
import TableActionButton from './TableActionButton';

const SpecialtyTable = ({ specialties, actions }) => (
    <Table striped bordered hover>
        <thead>
            <tr>
                <th>Nombre</th>
                <th>Acciones</th>
            </tr>
        </thead>
        <tbody>
            {specialties.map(specialty => (
                <tr key={specialty.id}>
                    <td>{specialty.name}</td>
                    <td>
                        <TableActionButton
                            tooltip="Editar especialidad"
                            variant="outline-warning"
                            className="me-2"
                            onClick={() => actions.onEdit(specialty)}
                        >
                            <FaEdit />
                        </TableActionButton>
                        <TableActionButton
                            tooltip="Eliminar especialidad"
                            variant="outline-danger"
                            onClick={() => actions.onDelete(specialty)}
                        >
                            <FaTrash />
                        </TableActionButton>
                    </td>
                </tr>
            ))}
        </tbody>
    </Table>
);

export default SpecialtyTable;
