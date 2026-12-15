import React from 'react';
import { Alert, Badge, Button, Spinner, Table } from 'react-bootstrap';
import { FaDownload, FaExclamationCircle, FaEye, FaFile, FaFileAlt } from 'react-icons/fa';
import { formatNumericDate, formatShortDate } from '../../utils/dateUtils';
import { MobileCard, MobileCardActions, MobileCardList } from '../MobileCards/MobileCards';

const PatientReportList = ({ reports, loading, error, forbidden, showCards, onPreview, onDownload }) => {
    if (loading) {
        return (
            <div className="text-center py-3">
                <Spinner animation="border" size="sm" variant="primary" />
                <div className="text-muted mt-2" style={{ fontSize: '0.9rem' }}>
                    Cargando informes...
                </div>
            </div>
        );
    }
    if (forbidden) {
        return (
            <Alert variant="info" className="d-flex align-items-center mb-0">
                <FaExclamationCircle className="me-2" />
                <div>No estás asignado a este paciente, así que no podés ver sus informes.</div>
            </Alert>
        );
    }
    if (error) {
        return (
            <Alert variant="danger" className="d-flex align-items-center mb-0">
                <FaExclamationCircle className="me-2" />
                <div>{error}</div>
            </Alert>
        );
    }
    if (reports.length === 0) {
        return (
            <div className="empty-state">
                <FaFileAlt className="empty-state-icon" />
                <div>Este paciente aún no tiene informes.</div>
            </div>
        );
    }
    if (showCards) {
        return (
            <MobileCardList>
                {reports.map(report => (
                    <MobileCard
                        key={report.id}
                        openLabel={`Abrir ${report.title}`}
                        onOpen={() => report.file && onPreview(report)}
                    >
                        <p className="mobile-card-title mb-1">{report.title}</p>
                        <div className="mobile-card-meta">
                            <Badge bg="info" className="specialty-badge">
                                {report.specialty?.name || 'N/A'}
                            </Badge>
                        </div>
                        <div className="mobile-card-meta">
                            {report.doctor?.name || 'N/A'} · {formatShortDate(report.date)}
                        </div>
                        <MobileCardActions>
                            <Button
                                variant="outline-secondary"
                                onClick={() => onPreview(report)}
                                disabled={!report.file}
                            >
                                <FaFile />
                                Abrir
                            </Button>
                            <Button
                                variant="outline-success"
                                onClick={() => onDownload(report)}
                                disabled={!report.file?.downloadUrl}
                            >
                                <FaDownload />
                                Descargar
                            </Button>
                        </MobileCardActions>
                    </MobileCard>
                ))}
            </MobileCardList>
        );
    }
    return (
        <Table responsive hover className="reports-table">
            <thead>
                <tr>
                    <th>Título</th>
                    <th>Fecha</th>
                    <th>Especialidad</th>
                    <th>Terapeuta</th>
                    <th>Acciones</th>
                </tr>
            </thead>
            <tbody>
                {reports.map(report => (
                    <tr key={report.id}>
                        <td>
                            <strong className="report-title">{report.title}</strong>
                        </td>
                        <td className="date-text">{formatNumericDate(report.date)}</td>
                        <td>
                            <Badge bg="info" className="specialty-badge">
                                {report.specialty?.name || 'N/A'}
                            </Badge>
                        </td>
                        <td>{report.doctor?.name || 'N/A'}</td>
                        <td>
                            <div className="report-actions">
                                <Button
                                    variant="outline-secondary"
                                    size="sm"
                                    onClick={() => onPreview(report)}
                                    title="Ver archivo"
                                    disabled={!report.file}
                                >
                                    <FaEye />
                                </Button>
                                <Button
                                    variant="outline-success"
                                    size="sm"
                                    onClick={() => onDownload(report)}
                                    title="Descargar archivo"
                                    disabled={!report.file?.downloadUrl}
                                >
                                    <FaDownload />
                                </Button>
                            </div>
                        </td>
                    </tr>
                ))}
            </tbody>
        </Table>
    );
};

export default PatientReportList;
