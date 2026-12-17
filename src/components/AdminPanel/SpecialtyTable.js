import React from 'react';
import { Table } from 'react-bootstrap';
import { FaEdit, FaTrash } from 'react-icons/fa';
import TableActionButton from './TableActionButton';

const SpecialtyTable = ({ specialties, actions }) => (
    <Table responsive hover className="reports-table specialties-table">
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
                        <div className="report-actions">
                            <TableActionButton
                                tooltip="Editar especialidad"
                                variant="outline-secondary"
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
                        </div>
                    </td>
                </tr>
            ))}
        </tbody>
    </Table>
);

export default SpecialtyTable;
