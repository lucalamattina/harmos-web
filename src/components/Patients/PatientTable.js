import React from 'react';
import { Button, OverlayTrigger, Table, Tooltip } from 'react-bootstrap';
import { FaEdit, FaEye, FaTrash } from 'react-icons/fa';
import { statusLabel, statusVariant } from './patientStatus';

const PatientTable = ({ patients, isAdmin, actions }) => (
    <Table responsive hover className="patients-table">
        <thead>
            <tr>
                <th>Nombre</th>
                <th>Teléfono</th>
                <th>Estado</th>
                <th>Acciones</th>
            </tr>
        </thead>
        <tbody>
            {patients.length > 0 ? (
                patients.map(patient => (
                    <tr key={patient.id}>
                        <td>{`${patient.firstName} ${patient.lastName}`}</td>
                        <td>
                            <div className="d-flex align-items-center">
                                <i className="bi bi-telephone me-2"></i>
                                {patient.phone}
                            </div>
                        </td>
                        <td>
                            <span className={`badge text-bg-${statusVariant(patient.status)}`}>
                                {statusLabel(patient.status)}
                            </span>
                        </td>
                        <td>
                            <div className="patient-actions">
                                <OverlayTrigger placement="top" overlay={<Tooltip id={`tooltip-view-patient-${patient.id}`}>Ver paciente</Tooltip>}>
                                    <Button
                                        variant="outline-primary"
                                        size="sm"
                                        className="patient-action-btn"
                                        aria-label="Ver paciente"
                                        onClick={() => actions.onView(patient.id)}
                                    >
                                        <FaEye />
                                    </Button>
                                </OverlayTrigger>
                                {isAdmin && (
                                    <>
                                        <OverlayTrigger placement="top" overlay={<Tooltip id={`tooltip-edit-patient-${patient.id}`}>Editar paciente</Tooltip>}>
                                            <Button
                                                variant="outline-secondary"
                                                size="sm"
                                                className="patient-action-btn"
                                                aria-label="Editar paciente"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    actions.onEdit(patient);
                                                }}
                                            >
                                                <FaEdit />
                                            </Button>
                                        </OverlayTrigger>
                                        <OverlayTrigger placement="top" overlay={<Tooltip id={`tooltip-delete-patient-${patient.id}`}>Eliminar paciente</Tooltip>}>
                                            <Button
                                                variant="outline-danger"
                                                size="sm"
                                                className="patient-action-btn"
                                                aria-label="Eliminar paciente"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    actions.onDelete(patient);
                                                }}
                                            >
                                                <FaTrash />
                                            </Button>
                                        </OverlayTrigger>
                                    </>
                                )}
                            </div>
                        </td>
                    </tr>
                ))
            ) : (
                <tr>
                    <td colSpan="4" className="text-center">
                        No se encontraron pacientes con ese nombre
                    </td>
                </tr>
            )}
        </tbody>
    </Table>
);

export default PatientTable;
