import React from 'react';
import { Alert, Button, Modal } from 'react-bootstrap';
import SpecialtyBadge from '../SpecialtyBadge/SpecialtyBadge';
import PatientReportList from './PatientReportList';
import { statusLabel, statusVariant } from './patientStatus';

const PatientDetailModal = ({ show, patient, isAdmin, reports, showCards, onHide, onAddDoctors, onPreviewReport, onDownloadReport, downloadError }) => {
    const doctorCount = patient?.doctors?.length || 0;
    return (
        <Modal
            show={show}
            onHide={onHide}
            size="lg"
            dialogClassName="modal-dialog-responsive"
            centered
        >
            <Modal.Header className="border-bottom-0 sticky-top bg-white" style={{ zIndex: 1031 }} closeButton>
                <Modal.Title>
                    {patient
                        ? `${patient.firstName} ${patient.lastName}`
                        : 'Detalles del paciente'}
                </Modal.Title>
            </Modal.Header>
            {patient && (
                <div
                    className="patient-metadata sticky-top bg-light mb-0 p-3"
                    style={{ top: '56px', zIndex: 1030, borderRadius: 0 }}
                >
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                        <div className="d-flex flex-wrap gap-3">
                            <small className="text-muted">
                                <i className="bi bi-telephone me-1"></i>
                                {patient.phone || '—'}
                            </small>
                            <small className="text-muted">
                                <i className="bi bi-people me-1"></i>
                                {doctorCount} terapeuta{doctorCount === 1 ? '' : 's'}
                            </small>
                            {!reports.forbidden && (
                                <small className="text-muted">
                                    <i className="bi bi-file-earmark-text me-1"></i>
                                    {reports.reports.length} informe{reports.reports.length === 1 ? '' : 's'}
                                </small>
                            )}
                        </div>
                        <span className={`badge text-bg-${statusVariant(patient.status)}`}>
                            {statusLabel(patient.status)}
                        </span>
                    </div>
                </div>
            )}
            <Modal.Body>
                {patient && (
                    <div className="patient-details">
                        <div className="mb-4">
                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <h6 className="mb-0">
                                    <i className="bi bi-people me-2"></i>
                                    Terapeutas asignados
                                </h6>
                                {isAdmin && (
                                    <Button
                                        variant="outline-primary"
                                        size="sm"
                                        onClick={onAddDoctors}
                                    >
                                        <i className="bi bi-plus-circle me-1"></i>
                                        Agregar terapeutas
                                    </Button>
                                )}
                            </div>
                            {patient.doctors && patient.doctors.length > 0 ? (
                                <div className="doctors-list">
                                    {patient.doctors.map((doctor, index) => (
                                        <div key={index} className="doctor-item p-2 mb-2 border rounded">
                                            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                                                <span className="fw-medium">
                                                    <i className="bi bi-person-circle me-2 text-muted"></i>
                                                    {doctor.name}
                                                </span>
                                                <div>
                                                    {doctor.specialty && (
                                                        <SpecialtyBadge name={doctor.specialty} />
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-muted fst-italic">
                                    No hay terapeutas asignados
                                </div>
                            )}
                        </div>

                        <hr />

                        <div className="reports-section">
                            <h6 className="mb-3">
                                <i className="bi bi-file-earmark-text me-2"></i>
                                Informes del paciente
                                {!reports.loading && !reports.forbidden && (
                                    <span className="badge bg-secondary ms-2">{reports.reports.length}</span>
                                )}
                            </h6>
                            {downloadError && <Alert variant="danger">{downloadError}</Alert>}
                            <PatientReportList
                                reports={reports.reports}
                                loading={reports.loading}
                                error={reports.error}
                                forbidden={reports.forbidden}
                                showCards={showCards}
                                onPreview={onPreviewReport}
                                onDownload={onDownloadReport}
                            />
                        </div>
                    </div>
                )}
            </Modal.Body>
            <Modal.Footer className="border-0 d-flex justify-content-center">
                <Button variant="primary" className="px-5" onClick={onHide}>
                    Cerrar
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default PatientDetailModal;
