import React from 'react';
import { Badge, Button, Table } from 'react-bootstrap';
import { FaDownload, FaEdit, FaEye, FaFile, FaTrash } from 'react-icons/fa';
import { formatNumericDate } from '../../utils/dateUtils';

const ReportTable = ({ reports, actions }) => (
    <Table responsive hover className="reports-table">
        <thead>
            <tr>
                <th>Título</th>
                <th>Paciente</th>
                <th>Especialidad</th>
                <th>Terapeuta</th>
                <th>Fecha</th>
                <th>Acciones</th>
            </tr>
        </thead>
        <tbody>
            {reports.length > 0 ? (
                reports.map(report => (
                    <tr key={report.id}>
                        <td>
                            <strong className="report-title">{report.title}</strong>
                        </td>
                        <td>{`${report.patient?.firstName} ${report.patient?.lastName}` || 'N/A'}</td>
                        <td>
                            <Badge bg="info" className="specialty-badge">
                                {report.specialty?.name || 'N/A'}
                            </Badge>
                        </td>
                        <td>{report.doctor?.name || 'N/A'}</td>
                        <td className="date-text">{formatNumericDate(report.date)}</td>
                        <td>
                            <div className="report-actions">
                                <Button
                                    variant="outline-info"
                                    size="sm"
                                    onClick={() => actions.onView(report.id)}
                                    title="Ver detalles"
                                >
                                    <FaEye />
                                </Button>
                                <Button
                                    variant="outline-secondary"
                                    size="sm"
                                    onClick={() => actions.onPreview(report)}
                                    title="Ver archivo"
                                >
                                    <FaFile />
                                </Button>
                                <Button
                                    variant="outline-success"
                                    size="sm"
                                    onClick={() => actions.onDownload(report)}
                                    title="Descargar archivo"
                                >
                                    <FaDownload />
                                </Button>
                                {actions.canModify(report) && (
                                    <Button
                                        variant="outline-warning"
                                        size="sm"
                                        onClick={() => actions.onEdit(report)}
                                        title="Editar reporte"
                                    >
                                        <FaEdit />
                                    </Button>
                                )}
                                {actions.canModify(report) && (
                                    <Button
                                        variant="outline-danger"
                                        size="sm"
                                        onClick={() => actions.onDelete(report)}
                                        title="Eliminar"
                                    >
                                        <FaTrash />
                                    </Button>
                                )}
                            </div>
                        </td>
                    </tr>
                ))
            ) : (
                <tr>
                    <td colSpan="6" className="text-center text-muted">
                        No se encontraron informes
                    </td>
                </tr>
            )}
        </tbody>
    </Table>
);

export default ReportTable;
