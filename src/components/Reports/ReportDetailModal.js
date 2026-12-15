import React from 'react';
import { Button, Col, Modal, Row } from 'react-bootstrap';
import { FaDownload, FaEye } from 'react-icons/fa';
import { formatDate } from '../../utils/dateUtils';

const ReportDetailModal = ({ show, report, onHide, onPreview, onDownload }) => (
    <Modal show={show} onHide={onHide} size="lg">
        <Modal.Header closeButton>
            <Modal.Title>Detalles del informe</Modal.Title>
        </Modal.Header>
        <Modal.Body>
            {report && (
                <Row>
                    <Col md={12} className="mb-3">
                        <h4 className="text-primary">{report.title}</h4>
                    </Col>
                    <Col md={6}>
                        <p><strong>Paciente:</strong> {`${report.patient?.firstName} ${report.patient?.lastName}` || 'N/A'}</p>
                        <p><strong>Especialidad:</strong> {report.specialty?.name || 'N/A'}</p>
                    </Col>
                    <Col md={6}>
                        <p><strong>Terapeuta:</strong> {report.doctor?.name || 'N/A'}</p>
                        <p><strong>Fecha de creación:</strong> {formatDate(report.date)}</p>
                    </Col>
                    <Col md={12} className="mt-3">
                        <div className="d-flex gap-2">
                            <Button
                                variant="primary"
                                onClick={() => onPreview(report)}
                            >
                                <FaEye className="me-2" />
                                Ver archivo
                            </Button>
                            <Button
                                variant="outline-primary"
                                onClick={() => onDownload(report)}
                            >
                                <FaDownload className="me-2" />
                                Descargar
                            </Button>
                        </div>
                    </Col>
                </Row>
            )}
        </Modal.Body>
    </Modal>
);

export default ReportDetailModal;
