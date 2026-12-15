import React, { useState, useEffect, useContext, useCallback, useMemo } from 'react';
import { 
    Button, 
    Form, 
    Modal, 
    Container, 
    Table, 
    InputGroup, 
    Row, 
    Col, 
    Spinner, 
    Alert,
    Card,
    Badge
} from "react-bootstrap";
import { FaEye, FaDownload, FaPlus, FaTrash, FaFile, FaEdit } from 'react-icons/fa';
import api from '../../api/api';
import { PATIENT_SORT } from '../../api/patients';
import { AuthContext } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { getTokenUserId } from '../../utils/auth';
import { useMobileDetection, useCardLayout } from '../../hooks/useMobileDetection';
import { usePeriodicSync } from '../../hooks/usePeriodicSync';
import { formatDate, formatNumericDate, formatShortDate } from '../../utils/dateUtils';
import { parseApiError } from '../../utils/apiErrors';
import Pagination from '../Pagination/Pagination';
import FileViewer from '../FileViewer/FileViewer';
import ReportFormModal from './ReportFormModal';
import { MobileCard, MobileCardActions, MobileCardList, MoreActionsMenu } from '../MobileCards/MobileCards';
import { fetchReportFile, toViewerData, triggerDownload } from '../../utils/reportFiles';
import './Reports.css';
import FilterCard, { FilterField } from '../FilterCard/FilterCard';

const Reports = () => {
    const { isAdmin, currentUser: user } = useContext(AuthContext);
    const isMobile = useMobileDetection();
    // Cards instead of a table on phones and portrait tablets (up to 991px).
    const showCards = useCardLayout();
    
    const { syncNow } = usePeriodicSync(() => {});

    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [tableLoading, setTableLoading] = useState(false);
    const [error, setError] = useState(null);
    
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedPatient, setSelectedPatient] = useState('');
    const [selectedSpecialty, setSelectedSpecialty] = useState('');
    const [selectedDoctor, setSelectedDoctor] = useState('');
    const [patients, setPatients] = useState([]);
    const [specialties, setSpecialties] = useState([]);
    const [doctors, setDoctors] = useState([]);
    
    const [showForm, setShowForm] = useState(false);
    const [formReport, setFormReport] = useState(null);
    const [showViewModal, setShowViewModal] = useState(false);
    const [selectedReport, setSelectedReport] = useState(null);
    
    const [showFileViewer, setShowFileViewer] = useState(false);
    const [selectedFileData, setSelectedFileData] = useState(null);
    const [fileViewerLoading, setFileViewerLoading] = useState(false);
    const [viewerReportId, setViewerReportId] = useState(null);
    const [fileViewerError, setFileViewerError] = useState(null);
    
    const [currentPage, setCurrentPage] = useState(0);
    const [pageSize] = useState(10);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);
    
    const [isFilterChange, setIsFilterChange] = useState(false);

    const confirm = useConfirm();

    const [filtersExpanded, setFiltersExpanded] = useState(!isMobile);

    const [sortBy, setSortBy] = useState('date');
    const [sortDirection, setSortDirection] = useState('desc');

    const fetchReports = useCallback(async (page = 0) => {
        try {
            if (loading) {
                setLoading(true);
            } else {
                setTableLoading(true);
            }
            
            const params = new URLSearchParams();
            params.append('page', page.toString());
            params.append('size', pageSize.toString());
            params.append('sortBy', sortBy);
            params.append('sortDirection', sortDirection);
            
            if (selectedPatient) params.append('patientId', selectedPatient);
            if (selectedSpecialty) params.append('specialtyId', selectedSpecialty);
            if (selectedDoctor) params.append('doctorId', selectedDoctor);
            if (searchTerm.trim()) params.append('title', searchTerm.trim());
            
            const response = await api.get(`/api/reports/all?${params.toString()}`);
            
            const responseData = response.data;
            if (responseData && Array.isArray(responseData.reports)) {
                setReports(responseData.reports);
                setTotalPages(responseData.totalPages || 0);
                setTotalElements(responseData.totalElements || 0);
                setCurrentPage(responseData.currentPage || 0);
            } else {
                setReports([]);
                setTotalPages(0);
                setTotalElements(0);
            }
        } catch (err) {
            console.error('Error al cargar reportes:', err);
            setError('Error al cargar los reportes');
            setReports([]);
            setTotalPages(0);
            setTotalElements(0);
        } finally {
            setLoading(false);
            setTableLoading(false);
        }
    }, [pageSize, selectedPatient, selectedSpecialty, selectedDoctor, searchTerm, sortBy, sortDirection, loading]);

    useEffect(() => {
        fetchPatients();
        fetchSpecialties();
        fetchDoctors();
        fetchReports(0);
    }, [fetchReports]);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            setIsFilterChange(true);
            setCurrentPage(0);
            fetchReports(0);
            setIsFilterChange(false);
        }, searchTerm ? 500 : 0);

        return () => clearTimeout(timeoutId);
    }, [selectedPatient, selectedSpecialty, selectedDoctor, searchTerm, sortBy, sortDirection, fetchReports]);

    // Page changes fetch here, unless the change came from a filter.
    useEffect(() => {
        if (!isFilterChange) {
            fetchReports(currentPage);
        }
    }, [currentPage, fetchReports, isFilterChange]);

    useEffect(() => {
        setFiltersExpanded(!isMobile);
    }, [isMobile]);

    const fetchPatients = async () => {
        try {
            // Admins see every patient; therapists only their own, so doctorId is sent explicitly.
            const params = new URLSearchParams([['page', '0'], ['size', '1000'], ...PATIENT_SORT]);
            if (!isAdmin) {
                const userId = getTokenUserId();
                if (!userId) {
                    setPatients([]);
                    return;
                }
                params.append('doctorId', userId);
            }
            const response = await api.get(`/api/patients?${params.toString()}`);
            const patientsData = response.data;
            if (Array.isArray(patientsData)) {
                setPatients(patientsData);
            } else if (patientsData && Array.isArray(patientsData.content)) {
                setPatients(patientsData.content);
            } else if (patientsData && Array.isArray(patientsData.data)) {
                setPatients(patientsData.data);
            } else {
                setPatients([]);
            }
        } catch (err) {
            console.error('Error al cargar pacientes:', err);
            setPatients([]);
        }
    };

    const fetchSpecialties = async () => {
        try {
            const response = await api.get('/api/specialties');
            const specialtiesData = response.data;
            if (Array.isArray(specialtiesData)) {
                setSpecialties(specialtiesData);
            } else if (specialtiesData && Array.isArray(specialtiesData.content)) {
                setSpecialties(specialtiesData.content);
            } else if (specialtiesData && Array.isArray(specialtiesData.data)) {
                setSpecialties(specialtiesData.data);
            } else {
                setSpecialties([]);
            }
        } catch (err) {
            console.error('Error al cargar especialidades:', err);
            setSpecialties([]);
        }
    };

    const fetchDoctors = async () => {
        try {
            const response = await api.get('/api/users?page=0&size=1000');
            const doctorsData = response.data;
            if (Array.isArray(doctorsData)) {
                setDoctors(doctorsData);
            } else if (doctorsData && Array.isArray(doctorsData.content)) {
                setDoctors(doctorsData.content);
            } else if (doctorsData && Array.isArray(doctorsData.data)) {
                setDoctors(doctorsData.data);
            } else {
                setDoctors([]);
            }
        } catch (err) {
            console.error('Error al cargar doctores:', err);
            setDoctors([]);
        }
    };

    const ownSpecialty = useMemo(
        () => specialties.find(specialty => specialty.name === user?.specialty) || null,
        [specialties, user]
    );
    const canCreateReport = isAdmin || Boolean(ownSpecialty);
    const missingSpecialty = !isAdmin && !user?.specialty;

    const filteredReports = useMemo(() => reports || [], [reports]);

    const handleFilePreview = async (report) => {
        setFileViewerError(null);
        setSelectedFileData(null);
        setViewerReportId(report.id);
        setFileViewerLoading(true);
        setShowFileViewer(true);
        try {
            const file = await fetchReportFile(report.id);
            setSelectedFileData(toViewerData(file));
        } catch (error) {
            console.error('Error al cargar archivo:', error);
            setFileViewerError(parseApiError(error, 'Error al cargar el archivo').message);
        } finally {
            setFileViewerLoading(false);
        }
    };

    const handleFileDownload = async (report) => {
        try {
            const file = await fetchReportFile(report.id);
            if (!file?.download_url) {
                setError('URL de descarga no disponible');
                return;
            }
            triggerDownload(file.download_url, file.filename || 'reporte');
        } catch (error) {
            console.error('Error al descargar archivo:', error);
            setError(parseApiError(error, 'Error al descargar el archivo').message);
        }
    };

    const openCreateModal = () => {
        setFormReport(null);
        setShowForm(true);
    };

    const openEditModal = (report) => {
        setFormReport(report);
        setShowForm(true);
    };

    const handleFormSaved = () => {
        if (formReport) {
            fetchReports(currentPage);
        } else {
            fetchReports(0);
            setCurrentPage(0);
        }
        syncNow();
        setError(null);
    };

    const handleFormReportGone = () => {
        setError('El informe ya no existe.');
        fetchReports(currentPage);
    };

    const openViewModal = async (reportId) => {
        try {
            const response = await api.get(`/api/reports/${reportId}`);
            setSelectedReport(response.data);
            setShowViewModal(true);
        } catch (error) {
            console.error('Error al cargar reporte:', error);
            setError('Error al cargar el reporte');
        }
    };

    const openDeleteModal = (report) => {
        confirm({
            title: 'Eliminar informe',
            message: `¿Seguro que querés eliminar el informe "${report.title}"?`,
            warning: 'Esta acción no se puede deshacer. También se elimina el archivo del informe.',
            onConfirm: async () => {
                try {
                    await api.delete(`/api/reports/${report.id}`);
                    fetchReports(currentPage);
                    setError(null);
                } catch (error) {
                    console.error('Error al eliminar reporte:', error);
                    const { message, status } = parseApiError(error, 'Error al eliminar el reporte');
                    if (status === 403) {
                        setError('No tenés permiso para realizar esta acción');
                    } else if (status === 404) {
                        setError('El informe ya no existe.');
                        fetchReports(currentPage);
                    } else {
                        setError(message);
                    }
                }
            },
        });
    };

    const activeFilterCount = [searchTerm, selectedPatient, selectedSpecialty, selectedDoctor].filter(Boolean).length;

    const clearFilters = useCallback(() => {
        setSearchTerm('');
        setSelectedPatient('');
        setSelectedSpecialty('');
        setSelectedDoctor('');
        setCurrentPage(0);
    }, []);

    const handlePageChange = useCallback((page) => {
        setCurrentPage(page);
    }, []);



    const canModify = (report) => isAdmin || (
        Boolean(report.doctor?.id) && Boolean(user?.id) && Number(report.doctor.id) === Number(user.id)
    );

    if (loading) {
        return (
            <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '200px' }}>
                <Spinner animation="border" variant="primary" />
            </Container>
        );
    }

    return (
        <Container className="reports-container">
            {error && <Alert variant="danger" dismissible onClose={() => setError(null)}>{error}</Alert>}

            <Alert variant="info" className="mb-3">
                <strong>Informes del sistema:</strong>
                {isAdmin
                    ? ' Estás viendo los informes de todos los terapeutas. Como administrador, podés eliminar cualquier informe.'
                    : ' Estás viendo los informes de tus pacientes. Solo podés eliminar los informes que creaste vos.'}
            </Alert>

            <FilterCard
                expanded={filtersExpanded}
                onToggle={() => setFiltersExpanded(!filtersExpanded)}
                activeCount={activeFilterCount}
                onClear={clearFilters}
                action={
                    <Button
                        className="create-button"
                        onClick={openCreateModal}
                        disabled={!canCreateReport}
                    >
                        <FaPlus className="me-2" />
                        Nuevo informe
                    </Button>
                }
                notice={missingSpecialty && (
                    <Alert variant="info" className="py-2">
                        Para cargar informes necesitás una especialidad. Pedile a la administración que te asigne una.
                    </Alert>
                )}
            >
                <FilterField>
                    <Form.Group>
                        <Form.Label>Buscar por título</Form.Label>
                        <InputGroup>
                            <InputGroup.Text>
                                <i className="bi bi-search"></i>
                            </InputGroup.Text>
                            <Form.Control
                                type="text"
                                placeholder="Buscar por título del informe..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </InputGroup>
                    </Form.Group>
                </FilterField>
                <FilterField>
                    <Form.Group>
                        <Form.Label>Paciente</Form.Label>
                        <Form.Select
                            value={selectedPatient}
                            onChange={(e) => setSelectedPatient(e.target.value)}
                        >
                            <option value="">Todos los pacientes</option>
                            {patients.map(patient => (
                                <option key={patient.id} value={patient.id}>
                                    {`${patient.firstName} ${patient.lastName}`}
                                </option>
                            ))}
                        </Form.Select>
                    </Form.Group>
                </FilterField>
                <FilterField>
                    <Form.Group>
                        <Form.Label>Especialidad</Form.Label>
                        <Form.Select
                            value={selectedSpecialty}
                            onChange={(e) => setSelectedSpecialty(e.target.value)}
                        >
                            <option value="">Todas las especialidades</option>
                            {specialties.map(specialty => (
                                <option key={specialty.id} value={specialty.id}>
                                    {specialty.name}
                                </option>
                            ))}
                        </Form.Select>
                    </Form.Group>
                </FilterField>
                <FilterField>
                    <Form.Group>
                        <Form.Label>Terapeuta</Form.Label>
                        <Form.Select
                            value={selectedDoctor}
                            onChange={(e) => setSelectedDoctor(e.target.value)}
                        >
                            <option value="">Todos los terapeutas</option>
                            {doctors.map(doctor => (
                                <option key={doctor.id} value={doctor.id}>
                                    {doctor.name}
                                </option>
                            ))}
                        </Form.Select>
                    </Form.Group>
                </FilterField>
            </FilterCard>

            <Card className="reports-table-container">
                <Card.Header className={`d-flex justify-content-between align-items-center gap-2 ${showCards ? '' : 'flex-wrap'}`}>
                    <span>Informes</span>
                    {showCards ? (
                        <Form.Select
                            size="sm"
                            className="w-auto"
                            aria-label="Ordenar informes"
                            value={`${sortBy}-${sortDirection}`}
                            onChange={(e) => {
                                const [by, direction] = e.target.value.split('-');
                                setSortBy(by);
                                setSortDirection(direction);
                            }}
                        >
                            <option value="date-desc">Más recientes primero</option>
                            <option value="date-asc">Más antiguos primero</option>
                            <option value="title-asc">Título A-Z</option>
                            <option value="title-desc">Título Z-A</option>
                        </Form.Select>
                    ) : (
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                            <Form.Group className="d-flex align-items-center gap-2 mb-0">
                                <Form.Label className="mb-0 small text-muted">Ordenar por</Form.Label>
                                <Form.Select
                                    size="sm"
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value)}
                                    style={{ width: 'auto' }}
                                >
                                    <option value="date">Fecha</option>
                                    <option value="title">Título</option>
                                    <option value="id">Id</option>
                                </Form.Select>
                            </Form.Group>
                            <Form.Group className="d-flex align-items-center gap-2 mb-0">
                                <Form.Label className="mb-0 small text-muted">Dirección</Form.Label>
                                <Form.Select
                                    size="sm"
                                    value={sortDirection}
                                    onChange={(e) => setSortDirection(e.target.value)}
                                    style={{ width: 'auto' }}
                                >
                                    <option value="desc">Descendente</option>
                                    <option value="asc">Ascendente</option>
                                </Form.Select>
                            </Form.Group>
                        </div>
                    )}
                </Card.Header>
                <Card.Body style={{position: 'relative', minHeight: '200px'}}>
                    {tableLoading && (
                        <div style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            backgroundColor: 'rgba(255, 255, 255, 0.8)',
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            zIndex: 10
                        }}>
                            <Spinner animation="border" variant="primary" />
                        </div>
                    )}
                    {showCards ? (
                        <MobileCardList emptyText="No se encontraron informes">
                            {filteredReports.map(report => (
                                <MobileCard
                                    key={report.id}
                                    openLabel={`Ver detalles de ${report.title}`}
                                    onOpen={() => openViewModal(report.id)}
                                >
                                    <p className="mobile-card-title mb-1">{report.title}</p>
                                    <div className="mobile-card-meta">
                                        <span>{report.patient ? `${report.patient.firstName} ${report.patient.lastName}` : 'N/A'}</span>
                                        <span aria-hidden="true">·</span>
                                        <Badge bg="info" className="specialty-badge">
                                            {report.specialty?.name || 'N/A'}
                                        </Badge>
                                    </div>
                                    <div className="mobile-card-meta">
                                        {report.doctor?.name || 'N/A'} · {formatShortDate(report.date)}
                                    </div>
                                    <MobileCardActions>
                                        <Button variant="outline-secondary" onClick={() => handleFilePreview(report)}>
                                            <FaFile />
                                            Abrir
                                        </Button>
                                        <Button variant="outline-success" onClick={() => handleFileDownload(report)}>
                                            <FaDownload />
                                            Descargar
                                        </Button>
                                        <MoreActionsMenu
                                            label={`Más acciones para ${report.title}`}
                                            onEdit={canModify(report) ? () => openEditModal(report) : null}
                                            onDelete={canModify(report) ? () => openDeleteModal(report) : null}
                                        />
                                    </MobileCardActions>
                                </MobileCard>
                            ))}
                        </MobileCardList>
                    ) : (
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
                                {filteredReports.length > 0 ? (
                                    filteredReports.map(report => (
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
                                                        onClick={() => openViewModal(report.id)}
                                                        title="Ver detalles"
                                                    >
                                                        <FaEye />
                                                    </Button>
                                                    <Button
                                                        variant="outline-secondary"
                                                        size="sm"
                                                        onClick={() => handleFilePreview(report)}
                                                        title="Ver archivo"
                                                    >
                                                        <FaFile />
                                                    </Button>
                                                    <Button
                                                        variant="outline-success"
                                                        size="sm"
                                                        onClick={() => handleFileDownload(report)}
                                                        title="Descargar archivo"
                                                    >
                                                        <FaDownload />
                                                    </Button>
                                                    {canModify(report) && (
                                                        <Button
                                                            variant="outline-warning"
                                                            size="sm"
                                                            onClick={() => openEditModal(report)}
                                                            title="Editar reporte"
                                                        >
                                                            <FaEdit />
                                                        </Button>
                                                    )}
                                                    {canModify(report) && (
                                                        <Button
                                                            variant="outline-danger"
                                                            size="sm"
                                                            onClick={() => openDeleteModal(report)}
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
                    )}
                </Card.Body>
                
                {totalPages > 1 && (
                    <Card.Footer>
                        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                            <div className="d-flex align-items-center">
                                <span className="text-muted me-3">
                                    Mostrando {reports.length} de {totalElements} informes
                                </span>
                            </div>
                            
                            <Pagination page={currentPage} totalPages={totalPages} onChange={handlePageChange} className="my-0" />
                        </div>
                    </Card.Footer>
                )}
            </Card>

            <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Detalles del informe</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedReport && (
                        <Row>
                            <Col md={12} className="mb-3">
                                <h4 className="text-primary">{selectedReport.title}</h4>
                            </Col>
                            <Col md={6}>
                                <p><strong>Paciente:</strong> {`${selectedReport.patient?.firstName} ${selectedReport.patient?.lastName}` || 'N/A'}</p>
                                <p><strong>Especialidad:</strong> {selectedReport.specialty?.name || 'N/A'}</p>
                            </Col>
                            <Col md={6}>
                                <p><strong>Terapeuta:</strong> {selectedReport.doctor?.name || 'N/A'}</p>
                                <p><strong>Fecha de creación:</strong> {formatDate(selectedReport.date)}</p>
                            </Col>
                            <Col md={12} className="mt-3">
                                <div className="d-flex gap-2">
                                    <Button
                                        variant="primary"
                                        onClick={() => handleFilePreview(selectedReport)}
                                    >
                                        <FaEye className="me-2" />
                                        Ver archivo
                                    </Button>
                                    <Button
                                        variant="outline-primary"
                                        onClick={() => handleFileDownload(selectedReport)}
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


            <ReportFormModal
                show={showForm}
                report={formReport}
                isAdmin={isAdmin}
                ownSpecialty={ownSpecialty}
                patients={patients}
                specialties={specialties}
                onSaved={handleFormSaved}
                onNotFound={handleFormReportGone}
                onHide={() => setShowForm(false)}
            />

            <FileViewer
                show={showFileViewer}
                onHide={() => setShowFileViewer(false)}
                fileData={selectedFileData}
                isLoading={fileViewerLoading}
                error={fileViewerError}
                onDownload={viewerReportId ? () => handleFileDownload({ id: viewerReportId }) : undefined}
            />
        </Container>
    );
};

export default Reports;