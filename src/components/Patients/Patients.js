import React, { useState, useEffect, useCallback, useContext } from 'react';
import { Button, Form, Modal, Container, Table, InputGroup, Spinner, Card, Badge, Alert, OverlayTrigger, Tooltip } from "react-bootstrap";
import { FaExclamationCircle, FaPlus, FaTrash, FaEye, FaDownload, FaFile, FaFileAlt, FaEdit } from 'react-icons/fa';
import api from '../../api/api';
import { PATIENT_SORT } from '../../api/patients';
import { parseApiError, isForbiddenError, PERMISSION_DENIED_MESSAGE } from '../../utils/apiErrors';
import { AuthContext } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useMobileDetection, useCardLayout } from '../../hooks/useMobileDetection';
import { formatNumericDate, formatShortDate } from '../../utils/dateUtils';
import FileViewer from '../FileViewer/FileViewer';
import { MineChip, MineChipField, MineLink } from '../MineFilter/MineFilter';
import FilterCard, { FilterField } from '../FilterCard/FilterCard';
import { fetchReportFile, toViewerData, triggerDownload } from '../../utils/reportFiles';
import './Patients.css';
import Pagination from '../Pagination/Pagination';
import DoctorPicker from '../DoctorPicker/DoctorPicker';
import PatientFormModal from './PatientFormModal';
import { statusLabel, statusVariant } from './patientStatus';
import { MobileCard, MobileCardActions, MobileCardList, MoreActionsMenu } from '../MobileCards/MobileCards';

const telHref = (phone) => `tel:${String(phone || '').replace(/[^\d+]/g, '')}`;

const Patients = () => {
    const { isAdmin, currentUser } = useContext(AuthContext);
    const isMobile = useMobileDetection();
    // Cards instead of a table on phones and portrait tablets (up to 991px).
    const showCards = useCardLayout();
    
    const [patients, setPatients] = useState([]);
    const [filteredPatients, setFilteredPatients] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    // Error from a single action (e.g. 403 on delete), shown as a dismissible
    // banner without replacing the list.
    const [actionError, setActionError] = useState(null);
    const [addDoctorError, setAddDoctorError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [formPatient, setFormPatient] = useState(null);
    const [showDetails, setShowDetails] = useState(false);
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [doctors, setDoctors] = useState([]);

    const [filtersExpanded, setFiltersExpanded] = useState(!isMobile);

    const [doctorSearchTerm, setDoctorSearchTerm] = useState('');
    const [doctorSpecialty, setDoctorSpecialty] = useState('');
    const [specialties, setSpecialties] = useState([]);
    const [selectedStatus, setSelectedStatus] = useState('');
    const [selectedSpecialty, setSelectedSpecialty] = useState('');
    const [doctorFilterTerm, setDoctorFilterTerm] = useState('');
    // Admins have no patients or schedules of their own, so they start seeing everyone.
    const [onlyMine, setOnlyMine] = useState(!isAdmin);
    const [statuses, setStatuses] = useState([]);
    const [showAddDoctor, setShowAddDoctor] = useState(false);
    const [selectedDoctors, setSelectedDoctors] = useState([]);
    
    const [currentPage, setCurrentPage] = useState(0);
    const [pageSize] = useState(10);
    const [totalPages, setTotalPages] = useState(0);

    const confirm = useConfirm();

    const [patientReports, setPatientReports] = useState([]);
    const [reportsLoading, setReportsLoading] = useState(false);
    const [reportsError, setReportsError] = useState(null);
    // 403 when fetching reports: the therapist is not assigned to this patient.
    const [reportsForbidden, setReportsForbidden] = useState(false);

    const [showFileViewer, setShowFileViewer] = useState(false);
    const [selectedFileData, setSelectedFileData] = useState(null);
    const [fileViewerLoading, setFileViewerLoading] = useState(false);
    const [viewerReportId, setViewerReportId] = useState(null);
    const [fileViewerError, setFileViewerError] = useState(null);

    const fetchStatuses = useCallback(async () => {
        try {
            const response = await api.get('/api/patients/statuses');
            if (Array.isArray(response.data)) {
                setStatuses(response.data);
            } else {
                setStatuses([]);
            }
        } catch (err) {
            setStatuses([]);
        }
    }, []);

    const fetchSpecialties = useCallback(async () => {
        try {
            const response = await api.get('/api/specialties');
            setSpecialties(response.data || []);
        } catch (err) {
            setSpecialties([]);
        }
    }, []);



    const myId = onlyMine ? currentUser?.id : null;

    const fetchPatients = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            params.append('page', currentPage);
            params.append('size', pageSize);
            PATIENT_SORT.forEach(([key, value]) => params.append(key, value));
            
            if (searchTerm) {
                params.append('name', searchTerm);
            }
            if (myId) {
                params.append('doctorId', myId);
            } else if (doctorFilterTerm) {
                params.append('doctor', doctorFilterTerm);
            }
            if (selectedStatus) {
                params.append('status', selectedStatus);
            }
            if (selectedSpecialty) {
                params.append('specialty', selectedSpecialty);
            }

            const response = await api.get(`/api/patients?${params.toString()}`);
            console.log(response.data.content);
            const patientsData = response.data.content || [];
            setPatients(patientsData);
            setFilteredPatients(patientsData);
            setTotalPages(response.data.totalPages);
            setLoading(false);
        } catch (err) {
            setError('Error al cargar los pacientes');
            setLoading(false);
        }
    }, [currentPage, pageSize, searchTerm, doctorFilterTerm, selectedStatus, selectedSpecialty, myId]);

    useEffect(() => {
        fetchPatients();
        fetchStatuses();
        fetchSpecialties();
    }, [fetchPatients, fetchStatuses, fetchSpecialties]);

    const handleDoctorFilterChange = (e) => {
        setDoctorFilterTerm(e.target.value);
        setCurrentPage(0);
    };

    const handleStatusFilterChange = (e) => {
        setSelectedStatus(e.target.value);
        setCurrentPage(0);
    };

    const handleSpecialtyChange = (e) => {
        setSelectedSpecialty(e.target.value);
        setCurrentPage(0);
    };

    const changeOnlyMine = (value) => {
        setOnlyMine(value);
        setDoctorFilterTerm('');
        setCurrentPage(0);
    };

    const showMineChip = onlyMine && currentUser?.id != null;

    const activeFilterCount = [showMineChip || doctorFilterTerm, searchTerm, selectedSpecialty, selectedStatus]
        .filter(Boolean).length;

    const mineChipProps = {
        label: `${currentUser?.name || 'Mis pacientes'} (vos)`,
        removeLabel: 'Quitar filtro de mis pacientes',
        onRemove: () => changeOnlyMine(false),
    };

    const fetchDoctors = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            params.append('page', '0');
            params.append('size', '1000');
            
            if (doctorSearchTerm) {
                params.append('name', doctorSearchTerm);
            }
            if (doctorSpecialty) {
                params.append('specialties', doctorSpecialty);
            }

            const response = await api.get(`/api/users?${params.toString()}`);
            const allDoctors = response.data.content || response.data || [];
            setDoctors(allDoctors);
        } catch (err) {
            setDoctors([]);
        }
    }, [doctorSearchTerm, doctorSpecialty]);

    useEffect(() => {
        if (showForm || showDetails) {
            api.get('/api/specialties')
                .then(res => setSpecialties(res.data))
                .catch(() => setSpecialties([]));

            fetchDoctors();
        }
    }, [showForm, showDetails, fetchDoctors]);

    useEffect(() => {
        if (showForm || showDetails) {
            fetchDoctors();
        }
    }, [fetchDoctors, showForm, showDetails]);

    const debouncedSearch = useCallback(
        (term) => {
            if (term.trim() === '') {
                setFilteredPatients(patients);
            } else {
                const filtered = patients.filter(patient => 
                    (`${patient.firstName} ${patient.lastName}`).toLowerCase().includes(term.toLowerCase())
                );
                setFilteredPatients(filtered);
            }
        },
        [patients]
    );

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            debouncedSearch(searchTerm);
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchTerm, debouncedSearch]);

    useEffect(() => {
        setFiltersExpanded(!isMobile);
    }, [isMobile]);

    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value);
        setCurrentPage(0);
    };

    const fetchPatientDetails = async (patientId) => {
        try {
            const response = await api.get(`/api/patients/${patientId}`);
            setSelectedPatient(response.data);
            setShowDetails(true);
            fetchPatientReports(patientId);
        } catch (err) {
            setError('Error al cargar los detalles del paciente');
        }
    };

    const fetchPatientReports = async (patientId) => {
        setReportsLoading(true);
        setReportsError(null);
        setReportsForbidden(false);
        try {
            const params = new URLSearchParams();
            params.append('page', '0');
            params.append('size', '100');
            params.append('sortBy', 'date');
            params.append('sortDirection', 'desc');
            params.append('patientId', patientId);

            const response = await api.get(`/api/reports/all?${params.toString()}`);
            const data = response.data;
            if (data && Array.isArray(data.reports)) {
                setPatientReports(data.reports);
            } else if (Array.isArray(data)) {
                setPatientReports(data);
            } else {
                setPatientReports([]);
            }
        } catch (err) {
            setPatientReports([]);
            if (isForbiddenError(err)) {
                setReportsForbidden(true);
                return;
            }
            console.error('Error al cargar informes del paciente:', err);
            setReportsError('Error al cargar los informes del paciente');
        } finally {
            setReportsLoading(false);
        }
    };

    const handleCloseDetails = () => {
        setShowDetails(false);
        setSelectedPatient(null);
        setPatientReports([]);
        setReportsError(null);
        setReportsForbidden(false);
    };

    const handleReportPreview = async (report) => {
        setFileViewerError(null);
        setSelectedFileData(null);
        setViewerReportId(report.id);
        setFileViewerLoading(true);
        setShowFileViewer(true);
        try {
            const file = await fetchReportFile(report.id);
            setSelectedFileData(toViewerData(file));
        } catch (err) {
            console.error('Error al cargar archivo:', err);
            setFileViewerError(parseApiError(err, 'Error al cargar el archivo').message);
        } finally {
            setFileViewerLoading(false);
        }
    };

    const handleReportDownload = async (report) => {
        try {
            const file = await fetchReportFile(report.id);
            if (!file?.download_url) {
                setError('No se encontró archivo para descargar');
                return;
            }
            triggerDownload(file.download_url, file.filename || 'informe');
        } catch (err) {
            console.error('Error al descargar archivo:', err);
            setError(parseApiError(err, 'Error al descargar el archivo').message);
        }
    };

    const handleAddDoctors = async () => {
        if (!isAdmin) {
            setAddDoctorError(PERMISSION_DENIED_MESSAGE);
            return;
        }

        if (selectedDoctors.length > 0 && selectedPatient) {
            setAddDoctorError('');
            try {
                const promises = selectedDoctors.map(doctorId => 
                    api.post(`/api/patients/${selectedPatient.id}/doctors/${doctorId}`)
                );
                
                await Promise.all(promises);
                await fetchPatients();
                
                const updatedPatientResponse = await api.get(`/api/patients/${selectedPatient.id}`);
                setSelectedPatient(updatedPatientResponse.data);
                
                setShowAddDoctor(false);
                setSelectedDoctors([]);
            } catch (err) {
                if (isForbiddenError(err)) {
                    setAddDoctorError(PERMISSION_DENIED_MESSAGE);
                    return;
                }
                setError('Error al agregar terapeutas al paciente');
            }
        }
    };

    const handleCloseAddDoctor = () => {
        setShowAddDoctor(false);
        setAddDoctorError('');
        setSelectedDoctors([]);
        setDoctorSearchTerm('');
        setDoctorSpecialty('');
    };

    const handleDeletePatient = (patient) => {
        if (!isAdmin) {
            setActionError(PERMISSION_DENIED_MESSAGE);
            return;
        }

        confirm({
            title: 'Eliminar paciente',
            message: `¿Seguro que querés eliminar a ${patient.firstName} ${patient.lastName}?`,
            onConfirm: async () => {
                try {
                    await api.delete(`/api/patients/${patient.id}`);
                    await fetchPatients();
                } catch (err) {
                    if (isForbiddenError(err)) {
                        setActionError(PERMISSION_DENIED_MESSAGE);
                        return;
                    }
                    setError('Error al eliminar el paciente');
                }
            },
        });
    };

    const handleOpenNew = () => {
        setFormPatient(null);
        setShowForm(true);
    };

    const handleOpenEdit = async (patient) => {
        if (!isAdmin) {
            setActionError(PERMISSION_DENIED_MESSAGE);
            return;
        }
        try {
            const response = await api.get(`/api/patients/${patient.id}`);
            setFormPatient(response.data);
            setShowForm(true);
        } catch (err) {
            setError('Error al cargar los datos del paciente para editar');
        }
    };

    const handleCloseForm = () => {
        setShowForm(false);
        setDoctorSearchTerm('');
        setDoctorSpecialty('');
    };

    if (loading) return (
        <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '200px' }}>
            <div className="text-center">
                <Spinner animation="border" role="status" variant="primary">
                    <span className="visually-hidden">Cargando...</span>
                </Spinner>
            </div>
        </Container>
    );
    if (error) return (
        <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '200px' }}>
            <div className="text-center text-danger">
                <i className="bi bi-exclamation-triangle-fill fs-1"></i>
                <p className="mt-2">{error}</p>
            </div>
        </Container>
    );

    return (
        <Container className="patients-container">
            {actionError && (
                <Alert
                    variant="danger"
                    dismissible
                    onClose={() => setActionError(null)}
                    className="d-flex align-items-center"
                >
                    <FaExclamationCircle className="me-2" />
                    <div>{actionError}</div>
                </Alert>
            )}

            <FilterCard
                expanded={filtersExpanded}
                onToggle={() => setFiltersExpanded(!filtersExpanded)}
                activeCount={activeFilterCount}
                onClear={() => {
                    setSearchTerm('');
                    setDoctorFilterTerm('');
                    setOnlyMine(false);
                    setSelectedSpecialty('');
                    setSelectedStatus('');
                    setCurrentPage(0);
                }}
                action={isAdmin && (
                    <Button
                className="create-button"
                onClick={handleOpenNew}
                    >
                <FaPlus className="me-2" />
                Nuevo paciente
                    </Button>
                )}
                summary={showMineChip && <MineChip {...mineChipProps} />}
            >
                <FilterField>
                    <Form.Group>
                        <Form.Label>Buscar por nombre</Form.Label>
                        <InputGroup>
                            <InputGroup.Text>
                                <i className="bi bi-search"></i>
                            </InputGroup.Text>
                            <Form.Control
                                type="text"
                                placeholder="Buscar paciente por nombre..."
                                value={searchTerm}
                                onChange={handleSearchChange}
                            />
                        </InputGroup>
                    </Form.Group>
                </FilterField>
                <FilterField>
                    <Form.Group>
                        <div className="d-flex justify-content-between align-items-baseline">
                            <Form.Label>Terapeuta</Form.Label>
                            {!showMineChip && currentUser?.id != null && (
                                <MineLink onClick={() => changeOnlyMine(true)} />
                            )}
                        </div>
                        <InputGroup>
                            <InputGroup.Text>
                                <i className="bi bi-person"></i>
                            </InputGroup.Text>
                            {showMineChip ? (
                                <MineChipField {...mineChipProps} />
                            ) : (
                                <Form.Control
                                    type="text"
                                    placeholder="Filtrar por nombre de terapeuta..."
                                    value={doctorFilterTerm}
                                    onChange={handleDoctorFilterChange}
                                />
                            )}
                        </InputGroup>
                    </Form.Group>
                </FilterField>
                <FilterField>
                    <Form.Group>
                        <Form.Label>Especialidad</Form.Label>
                        <Form.Select
                            value={selectedSpecialty}
                            onChange={handleSpecialtyChange}
                        >
                            <option value="">Todas las especialidades</option>
                            {specialties.map(specialty => (
                                <option key={specialty.id} value={specialty.name}>
                                    {specialty.name}
                                </option>
                            ))}
                        </Form.Select>
                    </Form.Group>
                </FilterField>
                <FilterField>
                    <Form.Group>
                        <Form.Label>Estado</Form.Label>
                        <Form.Select
                            value={selectedStatus}
                            onChange={handleStatusFilterChange}
                        >
                            <option value="">Todos los estados</option>
                            {statuses.map(status => (
                                <option key={status} value={status}>
                                    {status === 'ACTIVE' ? 'Activo' : 
                                     status === 'INACTIVE' ? 'Inactivo' : 
                                     status === 'DISCHARGED' ? 'Dado de alta' :
                                     status === 'PENDING' ? 'Pendiente' :
                                     status === 'REFERRED' ? 'Derivado' : status}
                                </option>
                            ))}
                        </Form.Select>
                    </Form.Group>
                </FilterField>
            </FilterCard>

            <Card className="patients-table-container">
                <Card.Header className="d-flex justify-content-between align-items-center">
                    <span>Pacientes</span>
                </Card.Header>
                <Card.Body style={{position: 'relative', minHeight: '200px'}}>
                    {showCards ? (
                        <MobileCardList emptyText="No se encontraron pacientes con ese nombre">
                            {filteredPatients.map(patient => {
                                const name = `${patient.firstName} ${patient.lastName}`;
                                return (
                                    <MobileCard
                                        key={patient.id}
                                        openLabel={`Ver paciente ${name}`}
                                        onOpen={() => fetchPatientDetails(patient.id)}
                                    >
                                        <div className="mobile-card-header">
                                            <p className="mobile-card-title">{name}</p>
                                            <span className={`badge rounded-pill mobile-card-status bg-${statusVariant(patient.status)}`}>
                                                {statusLabel(patient.status)}
                                            </span>
                                        </div>
                                        {patient.phone && (
                                            <a
                                                className="mobile-card-tel"
                                                href={telHref(patient.phone)}
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <i className="bi bi-telephone me-2"></i>
                                                {patient.phone}
                                            </a>
                                        )}
                                        <MobileCardActions>
                                            <Button variant="outline-primary" onClick={() => fetchPatientDetails(patient.id)}>
                                                <FaEye />
                                                Ver paciente
                                            </Button>
                                            {isAdmin && (
                                                <MoreActionsMenu
                                                    label={`Más acciones para ${name}`}
                                                    onEdit={() => handleOpenEdit(patient)}
                                                    onDelete={() => handleDeletePatient(patient)}
                                                />
                                            )}
                                        </MobileCardActions>
                                    </MobileCard>
                                );
                            })}
                        </MobileCardList>
                    ) : (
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
                                {filteredPatients.length > 0 ? (
                                    filteredPatients.map(patient => (
                                        <tr key={patient.id}>
                                            <td>{`${patient.firstName} ${patient.lastName}`}</td>
                                            <td>
                                                <div className="d-flex align-items-center">
                                                    <i className="bi bi-telephone me-2"></i>
                                                    {patient.phone}
                                                </div>
                                            </td>
                                            <td>
                                                <span className={`badge bg-${statusVariant(patient.status)}`}>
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
                                                            onClick={() => fetchPatientDetails(patient.id)}
                                                        >
                                                            <FaEye />
                                                        </Button>
                                                    </OverlayTrigger>
                                                    {isAdmin && (
                                                        <>
                                                            <OverlayTrigger placement="top" overlay={<Tooltip id={`tooltip-edit-patient-${patient.id}`}>Editar paciente</Tooltip>}>
                                                                <Button
                                                                    variant="outline-warning"
                                                                    size="sm"
                                                                    className="patient-action-btn"
                                                                    aria-label="Editar paciente"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleOpenEdit(patient);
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
                                                                        handleDeletePatient(patient);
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
                    )}
                </Card.Body>
            </Card>

            <Pagination page={currentPage} totalPages={totalPages} onChange={setCurrentPage} />



            <Modal
                show={showDetails}
                onHide={handleCloseDetails}
                size="lg"
                dialogClassName="modal-dialog-responsive"
                centered
            >
                <Modal.Header className="border-bottom-0 sticky-top bg-white" style={{ zIndex: 1031 }} closeButton>
                    <Modal.Title>
                        {selectedPatient
                            ? `${selectedPatient.firstName} ${selectedPatient.lastName}`
                            : 'Detalles del paciente'}
                    </Modal.Title>
                </Modal.Header>
                {selectedPatient && (
                    <div
                        className="patient-metadata sticky-top bg-light mb-0 p-3"
                        style={{ top: '56px', zIndex: 1030, borderRadius: 0 }}
                    >
                        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                            <div className="d-flex flex-wrap gap-3">
                                <small className="text-muted">
                                    <i className="bi bi-telephone me-1"></i>
                                    {selectedPatient.phone || '—'}
                                </small>
                                <small className="text-muted">
                                    <i className="bi bi-people me-1"></i>
                                    {selectedPatient.doctors?.length || 0} terapeuta{(selectedPatient.doctors?.length || 0) === 1 ? '' : 's'}
                                </small>
                                {!reportsForbidden && (
                                    <small className="text-muted">
                                        <i className="bi bi-file-earmark-text me-1"></i>
                                        {patientReports.length} informe{patientReports.length === 1 ? '' : 's'}
                                    </small>
                                )}
                            </div>
                            <span className={`badge bg-${
                                selectedPatient.status === 'ACTIVE' ? 'success' :
                                selectedPatient.status === 'INACTIVE' ? 'danger' :
                                selectedPatient.status === 'DISCHARGED' ? 'info' :
                                selectedPatient.status === 'PENDING' ? 'warning' :
                                selectedPatient.status === 'REFERRED' ? 'primary' : 'secondary'
                            }`}>
                                {selectedPatient.status === 'ACTIVE' ? 'Activo' :
                                 selectedPatient.status === 'INACTIVE' ? 'Inactivo' :
                                 selectedPatient.status === 'DISCHARGED' ? 'Dado de alta' :
                                 selectedPatient.status === 'PENDING' ? 'Pendiente' :
                                 selectedPatient.status === 'REFERRED' ? 'Derivado' : selectedPatient.status}
                            </span>
                        </div>
                    </div>
                )}
                <Modal.Body>
                    {selectedPatient && (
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
                                            onClick={() => {
                                                setAddDoctorError('');
                                                setShowAddDoctor(true);
                                                fetchDoctors();
                                            }}
                                        >
                                            <i className="bi bi-plus-circle me-1"></i>
                                            Agregar terapeutas
                                        </Button>
                                    )}
                                </div>
                                {selectedPatient.doctors && selectedPatient.doctors.length > 0 ? (
                                    <div className="doctors-list">
                                        {selectedPatient.doctors.map((doctor, index) => (
                                            <div key={index} className="doctor-item p-2 mb-2 border rounded">
                                                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                                                    <span className="fw-medium">
                                                        <i className="bi bi-person-circle me-2 text-muted"></i>
                                                        {doctor.name}
                                                    </span>
                                                    <div>
                                                        {doctor.specialty && (
                                                            <span className="badge bg-info me-1">{doctor.specialty}</span>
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
                                    {!reportsLoading && !reportsForbidden && (
                                        <span className="badge bg-secondary ms-2">{patientReports.length}</span>
                                    )}
                                </h6>

                                {reportsLoading ? (
                                    <div className="text-center py-3">
                                        <Spinner animation="border" size="sm" variant="primary" />
                                        <div className="text-muted mt-2" style={{ fontSize: '0.9rem' }}>
                                            Cargando informes...
                                        </div>
                                    </div>
                                ) : reportsForbidden ? (
                                    <Alert variant="info" className="d-flex align-items-center mb-0">
                                        <FaExclamationCircle className="me-2" />
                                        <div>No estás asignado a este paciente, así que no podés ver sus informes.</div>
                                    </Alert>
                                ) : reportsError ? (
                                    <Alert variant="danger" className="d-flex align-items-center mb-0">
                                        <FaExclamationCircle className="me-2" />
                                        <div>{reportsError}</div>
                                    </Alert>
                                ) : patientReports.length === 0 ? (
                                    <div className="empty-state">
                                        <FaFileAlt className="empty-state-icon" />
                                        <div>Este paciente aún no tiene informes.</div>
                                    </div>
                                ) : showCards ? (
                                    <MobileCardList>
                                        {patientReports.map(report => (
                                            <MobileCard
                                                key={report.id}
                                                openLabel={`Abrir ${report.title}`}
                                                onOpen={() => report.file && handleReportPreview(report)}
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
                                                        onClick={() => handleReportPreview(report)}
                                                        disabled={!report.file}
                                                    >
                                                        <FaFile />
                                                        Abrir
                                                    </Button>
                                                    <Button
                                                        variant="outline-success"
                                                        onClick={() => handleReportDownload(report)}
                                                        disabled={!report.file?.downloadUrl}
                                                    >
                                                        <FaDownload />
                                                        Descargar
                                                    </Button>
                                                </MobileCardActions>
                                            </MobileCard>
                                        ))}
                                    </MobileCardList>
                                ) : (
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
                                            {patientReports.map(report => (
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
                                                                onClick={() => handleReportPreview(report)}
                                                                title="Ver archivo"
                                                                disabled={!report.file}
                                                            >
                                                                <FaEye />
                                                            </Button>
                                                            <Button
                                                                variant="outline-success"
                                                                size="sm"
                                                                onClick={() => handleReportDownload(report)}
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
                                )}
                            </div>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer className="border-0 d-flex justify-content-center">
                    <Button variant="primary" className="px-5" onClick={handleCloseDetails}>
                        Cerrar
                    </Button>
                </Modal.Footer>
            </Modal>

            <FileViewer
                show={showFileViewer}
                onHide={() => {
                    setShowFileViewer(false);
                    setSelectedFileData(null);
                    setFileViewerError(null);
                    setViewerReportId(null);
                }}
                fileData={selectedFileData}
                isLoading={fileViewerLoading}
                error={fileViewerError}
                onDownload={viewerReportId ? () => handleReportDownload({ id: viewerReportId }) : undefined}
            />

            <Modal
                show={isAdmin && showAddDoctor}
                onHide={handleCloseAddDoctor}
                size="lg"
                centered
                className="modal-stacked"
                backdropClassName="modal-stacked-backdrop"
            >
                <Modal.Header closeButton>
                    <Modal.Title>Agregar terapeutas</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <DoctorPicker
                            doctors={doctors}
                            selectedIds={selectedDoctors}
                            onToggle={id => setSelectedDoctors(prev =>
                                prev.includes(id) ? prev.filter(d => d !== id) : [...prev, id]
                            )}
                            excludeIds={selectedPatient?.doctors?.map(d => d.id) || []}
                            searchTerm={doctorSearchTerm}
                            onSearchChange={setDoctorSearchTerm}
                            specialty={doctorSpecialty}
                            onSpecialtyChange={setDoctorSpecialty}
                            specialties={specialties}
                            emptyText="No hay terapeutas disponibles para agregar"
                        />
                        {addDoctorError && (
                            <Alert variant="danger" className="d-flex align-items-center mt-3 mb-0">
                                <FaExclamationCircle className="me-2" />
                                <div>{addDoctorError}</div>
                            </Alert>
                        )}
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={handleCloseAddDoctor}>
                        Cancelar
                    </Button>
                    <Button variant="primary" onClick={handleAddDoctors} disabled={selectedDoctors.length === 0}>
                        {selectedDoctors.length > 0 ? `Agregar (${selectedDoctors.length})` : 'Agregar'}
                    </Button>
                </Modal.Footer>
            </Modal>

            <PatientFormModal
                show={isAdmin && showForm}
                patient={formPatient}
                statuses={statuses}
                doctors={doctors}
                specialties={specialties}
                doctorSearchTerm={doctorSearchTerm}
                onDoctorSearchChange={setDoctorSearchTerm}
                doctorSpecialty={doctorSpecialty}
                onDoctorSpecialtyChange={setDoctorSpecialty}
                onSaved={fetchPatients}
                onHide={handleCloseForm}
            />
        </Container>
    );
};

export default Patients;