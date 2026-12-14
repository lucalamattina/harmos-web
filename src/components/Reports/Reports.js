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
    Badge,
    Collapse
} from "react-bootstrap";
import { FaEye, FaDownload, FaPlus, FaTrash, FaFile, FaFilter, FaExclamationCircle, FaChevronDown, FaChevronUp, FaEdit } from 'react-icons/fa';
import api from '../../api/api';
import { AuthContext } from '../../context/AuthContext';
import { getTokenUserId } from '../../utils/auth';
import { useMobileDetection, useCardLayout } from '../../hooks/useMobileDetection';
import { usePeriodicSync } from '../../hooks/usePeriodicSync';
import { formatDate, formatShortDate } from '../../utils/dateUtils';
import { parseApiError } from '../../utils/apiErrors';
import Pagination from '../Pagination/Pagination';
import { ALLOWED_DOCUMENT_TYPES, validateFile as validateFileAgainstAllowlist } from '../../utils/uploadValidation';
import FileViewer from '../FileViewer/FileViewer';
import { MobileCard, MobileCardActions, MobileCardList, MoreActionsMenu } from '../MobileCards/MobileCards';
import { fetchReportFile, toViewerData, triggerDownload } from '../../utils/reportFiles';
import './Reports.css';

// Reports accept documents plus a subset of images; extension and MIME must both match.
const REPORT_FILE_ALLOWLIST = {
    ...ALLOWED_DOCUMENT_TYPES,
    jpg:  'image/jpeg',
    jpeg: 'image/jpeg',
    png:  'image/png',
};
const REPORT_ACCEPT_ATTR = Object.keys(REPORT_FILE_ALLOWLIST).map(e => '.' + e).join(',');
const REPORT_MAX_SIZE_BYTES = 25 * 1024 * 1024;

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
    
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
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
    
    const [newReport, setNewReport] = useState({
        title: '',
        patientId: '',
        specialtyId: '',
        file: null
    });

    const [editReport, setEditReport] = useState({
        id: null,
        title: '',
        patientId: '',
        specialtyId: '',
        file: null
    });

    const [titleError, setTitleError] = useState('');
    const [patientError, setPatientError] = useState('');
    const [specialtyError, setSpecialtyError] = useState('');
    const [fileError, setFileError] = useState('');
    const [titleTouched, setTitleTouched] = useState(false);
    const [patientTouched, setPatientTouched] = useState(false);
    const [specialtyTouched, setSpecialtyTouched] = useState(false);
    const [fileTouched, setFileTouched] = useState(false);
    const [formError, setFormError] = useState('');

    const [editTitleError, setEditTitleError] = useState('');
    const [editPatientError, setEditPatientError] = useState('');
    const [editSpecialtyError, setEditSpecialtyError] = useState('');
    const [editFileError, setEditFileError] = useState('');
    const [editTitleTouched, setEditTitleTouched] = useState(false);
    const [editPatientTouched, setEditPatientTouched] = useState(false);
    const [editSpecialtyTouched, setEditSpecialtyTouched] = useState(false);
    const [editFileTouched, setEditFileTouched] = useState(false);
    const [editFormError, setEditFormError] = useState('');

    // Keeps the filter effect and the page effect from both fetching at once.
    const [isFilterChange, setIsFilterChange] = useState(false);

    const [creating, setCreating] = useState(false);
    const [updating, setUpdating] = useState(false);
    const [deleting, setDeleting] = useState(false);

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
            const params = new URLSearchParams({ page: '0', size: '1000' });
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

    const validateTitle = (value) => {
        if (!value || value.trim().length === 0) {
            return 'El título es obligatorio.';
        }
        if (value.trim().length < 3) {
            return 'El título debe tener al menos 3 caracteres.';
        }
        if (value.length > 255) {
            return 'El título no puede exceder 255 caracteres.';
        }
        return '';
    };

    const validatePatient = (value) => {
        if (!value || value === '') {
            return 'Seleccioná un paciente.';
        }
        return '';
    };

    const validateSpecialty = (value) => {
        if (!value || value === '') {
            return 'Seleccioná una especialidad.';
        }
        return '';
    };

    const validateFile = (file) => {
        if (!file) {
            return 'Seleccioná un archivo.';
        }

        const mismatch = validateFileAgainstAllowlist(file, REPORT_FILE_ALLOWLIST);
        if (mismatch) {
            return mismatch;
        }

        if (file.size > REPORT_MAX_SIZE_BYTES) {
            return 'El archivo no puede exceder 25MB.';
        }

        return '';
    };

    const handleTitleChange = (e) => {
        const value = e.target.value;
        setNewReport(prev => ({ ...prev, title: value }));
        if (titleTouched) {
            setTitleError(validateTitle(value));
        }
        if (formError) setFormError('');
    };

    const handlePatientChange = (e) => {
        const value = e.target.value;
        setNewReport(prev => ({ ...prev, patientId: value }));
        if (patientTouched) {
            setPatientError(validatePatient(value));
        }
        if (formError) setFormError('');
    };

    const handleSpecialtyChange = (e) => {
        const value = e.target.value;
        setNewReport(prev => ({ ...prev, specialtyId: value }));
        if (specialtyTouched) {
            setSpecialtyError(validateSpecialty(value));
        }
        if (formError) setFormError('');
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        setNewReport(prev => ({ ...prev, file }));
        if (fileTouched) {
            setFileError(validateFile(file));
        }
        if (formError) setFormError('');
    };

    const handleTitleBlur = () => {
        setTitleTouched(true);
        setTitleError(validateTitle(newReport.title));
    };

    const handlePatientBlur = () => {
        setPatientTouched(true);
        setPatientError(validatePatient(newReport.patientId));
    };

    const handleSpecialtyBlur = () => {
        setSpecialtyTouched(true);
        setSpecialtyError(validateSpecialty(newReport.specialtyId));
    };

    const handleFileBlur = () => {
        setFileTouched(true);
        setFileError(validateFile(newReport.file));
    };

    const clearFormErrors = () => {
        setTitleError('');
        setPatientError('');
        setSpecialtyError('');
        setFileError('');
        setFormError('');
        setTitleTouched(false);
        setPatientTouched(false);
        setSpecialtyTouched(false);
        setFileTouched(false);
    };

    const ownSpecialty = useMemo(
        () => specialties.find(specialty => specialty.name === user?.specialty) || null,
        [specialties, user]
    );
    const canCreateReport = isAdmin || Boolean(ownSpecialty);
    const missingSpecialty = !isAdmin && !user?.specialty;

    const openCreateModal = () => {
        setNewReport({ title: '', patientId: '', specialtyId: isAdmin ? '' : (ownSpecialty?.id || ''), file: null });
        clearFormErrors();
        setShowCreateModal(true);
    };

    const handleCloseCreateModal = () => {
        setShowCreateModal(false);
        setNewReport({ title: '', patientId: '', specialtyId: '', file: null });
        clearFormErrors();
    };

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

    const handleCreateReport = async (e) => {
        e.preventDefault();
        
        setFormError('');
        
        setTitleTouched(true);
        setPatientTouched(true);
        setSpecialtyTouched(true);
        setFileTouched(true);
        
        const titleErr = validateTitle(newReport.title);
        const patientErr = validatePatient(newReport.patientId);
        const specialtyErr = validateSpecialty(newReport.specialtyId);
        const fileErr = validateFile(newReport.file);
        
        setTitleError(titleErr);
        setPatientError(patientErr);
        setSpecialtyError(specialtyErr);
        setFileError(fileErr);
        
        if (titleErr || patientErr || specialtyErr || fileErr) {
            setFormError('Corregí los errores antes de continuar.');
            return;
        }

        setCreating(true);
        try {
            const formData = new FormData();
            formData.append('title', newReport.title);
            formData.append('patientId', newReport.patientId);
            formData.append('specialtyId', newReport.specialtyId);
            formData.append('file', newReport.file);

            await api.post('/api/reports', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            setShowCreateModal(false);
            setNewReport({ title: '', patientId: '', specialtyId: '', file: null });
            clearFormErrors();
            fetchReports(0);
            syncNow();
            setCurrentPage(0);
            setError(null);
        } catch (error) {
            console.error('Error al crear reporte:', error);
            const { fieldErrors, message, status } = parseApiError(error, 'Error al crear el reporte');

            if (status === 403) {
                setFormError('No tenés permiso para realizar esta acción');
                return;
            }

            if (status === 400 && fieldErrors && Object.keys(fieldErrors).length > 0) {
                let mapped = false;
                if (fieldErrors.title) {
                    setTitleTouched(true);
                    setTitleError(fieldErrors.title);
                    mapped = true;
                }
                if (fieldErrors.patientId) {
                    setPatientTouched(true);
                    setPatientError(fieldErrors.patientId);
                    mapped = true;
                }
                if (fieldErrors.specialtyId) {
                    setSpecialtyTouched(true);
                    setSpecialtyError(fieldErrors.specialtyId);
                    mapped = true;
                }
                // doctorId is derived by the server on POST, but surface it if present.
                if (fieldErrors.doctorId) {
                    mapped = true;
                }
                if (mapped) {
                    setFormError('Corregí los errores antes de continuar.');
                    return;
                }
                setFormError(message);
                return;
            }

            setFormError(message);
        } finally {
            setCreating(false);
        }
    };

    const handleDeleteReport = async () => {
        setDeleting(true);
        try {
            await api.delete(`/api/reports/${selectedReport.id}`);
            setShowDeleteModal(false);
            setSelectedReport(null);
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

            setShowDeleteModal(false);
            setSelectedReport(null);
        } finally {
            setDeleting(false);
        }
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
        setSelectedReport(report);
        setShowDeleteModal(true);
    };

    const openEditModal = (report) => {
        setSelectedReport(report);
        setEditReport({
            id: report.id,
            title: report.title || '',
            patientId: report.patient?.id || '',
            specialtyId: report.specialty?.id || '',
            file: null
        });
        clearEditFormErrors();
        setShowEditModal(true);
    };

    const handleCloseEditModal = () => {
        setShowEditModal(false);
        setEditReport({ id: null, title: '', patientId: '', specialtyId: '', file: null });
        clearEditFormErrors();
    };

    const validateEditTitle = (value) => validateTitle(value);
    const validateEditPatient = (value) => validatePatient(value);
    const validateEditSpecialty = (value) => validateSpecialty(value);
    const validateEditFile = (file) => {
        if (!file) return '';
        return validateFile(file);
    };

    const handleEditTitleChange = (e) => {
        const value = e.target.value;
        setEditReport(prev => ({ ...prev, title: value }));
        if (editTitleTouched) {
            setEditTitleError(validateEditTitle(value));
        }
        if (editFormError) setEditFormError('');
    };

    const handleEditPatientChange = (e) => {
        const value = e.target.value;
        setEditReport(prev => ({ ...prev, patientId: value }));
        if (editPatientTouched) {
            setEditPatientError(validateEditPatient(value));
        }
        if (editFormError) setEditFormError('');
    };

    const handleEditSpecialtyChange = (e) => {
        const value = e.target.value;
        setEditReport(prev => ({ ...prev, specialtyId: value }));
        if (editSpecialtyTouched) {
            setEditSpecialtyError(validateEditSpecialty(value));
        }
        if (editFormError) setEditFormError('');
    };

    const handleEditFileChange = (e) => {
        const file = e.target.files[0];
        setEditReport(prev => ({ ...prev, file }));
        if (editFileTouched) {
            setEditFileError(validateEditFile(file));
        }
        if (editFormError) setEditFormError('');
    };

    const handleEditTitleBlur = () => {
        setEditTitleTouched(true);
        setEditTitleError(validateEditTitle(editReport.title));
    };

    const handleEditPatientBlur = () => {
        setEditPatientTouched(true);
        setEditPatientError(validateEditPatient(editReport.patientId));
    };

    const handleEditSpecialtyBlur = () => {
        setEditSpecialtyTouched(true);
        setEditSpecialtyError(validateEditSpecialty(editReport.specialtyId));
    };

    const handleEditFileBlur = () => {
        setEditFileTouched(true);
        setEditFileError(validateEditFile(editReport.file));
    };

    const clearEditFormErrors = () => {
        setEditTitleError('');
        setEditPatientError('');
        setEditSpecialtyError('');
        setEditFileError('');
        setEditFormError('');
        setEditTitleTouched(false);
        setEditPatientTouched(false);
        setEditSpecialtyTouched(false);
        setEditFileTouched(false);
    };

    const handleUpdateReport = async (e) => {
        e.preventDefault();
        
        setEditFormError('');
        
        setEditTitleTouched(true);
        setEditPatientTouched(true);
        setEditSpecialtyTouched(true);
        setEditFileTouched(true);
        
        const titleError = validateEditTitle(editReport.title);
        const patientError = validateEditPatient(editReport.patientId);
        const specialtyError = validateEditSpecialty(editReport.specialtyId);
        const fileError = validateEditFile(editReport.file);
        
        setEditTitleError(titleError);
        setEditPatientError(patientError);
        setEditSpecialtyError(specialtyError);
        setEditFileError(fileError);
        
        if (titleError || patientError || specialtyError || fileError) {
            setEditFormError('Corregí los errores antes de continuar.');
            return;
        }

        setUpdating(true);
        try {
            const formData = new FormData();

            if (editReport.title !== selectedReport.title) {
                formData.append('title', editReport.title);
            }
            if (editReport.patientId !== selectedReport.patient?.id) {
                formData.append('patientId', editReport.patientId);
            }
            if (editReport.specialtyId !== selectedReport.specialty?.id) {
                formData.append('specialtyId', editReport.specialtyId);
            }
            if (editReport.file) {
                formData.append('file', editReport.file);
            }

            if (formData.entries().next().done) {
                setEditFormError('Modificá al menos un campo para actualizar el informe.');
                return;
            }

            await api.put(`/api/reports/${editReport.id}`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            setShowEditModal(false);
            setEditReport({ id: null, title: '', patientId: '', specialtyId: '', file: null });
            clearEditFormErrors();
            fetchReports(currentPage);
            syncNow();
            setError(null);
        } catch (error) {
            console.error('Error al actualizar reporte:', error);
            const { fieldErrors, message, status } = parseApiError(error, 'Error al actualizar el reporte');

            if (status === 403) {
                setEditFormError('No tenés permiso para realizar esta acción');
                return;
            }

            if (status === 404) {
                setEditFormError('');
                setShowEditModal(false);
                setEditReport({ id: null, title: '', patientId: '', specialtyId: '', file: null });
                clearEditFormErrors();
                setError('El informe ya no existe.');
                fetchReports(currentPage);
                return;
            }

            if (status === 400 && fieldErrors && Object.keys(fieldErrors).length > 0) {
                let mapped = false;
                if (fieldErrors.title) {
                    setEditTitleTouched(true);
                    setEditTitleError(fieldErrors.title);
                    mapped = true;
                }
                if (fieldErrors.patientId) {
                    setEditPatientTouched(true);
                    setEditPatientError(fieldErrors.patientId);
                    mapped = true;
                }
                if (fieldErrors.specialtyId) {
                    setEditSpecialtyTouched(true);
                    setEditSpecialtyError(fieldErrors.specialtyId);
                    mapped = true;
                }
                if (fieldErrors.doctorId) {
                    mapped = true;
                }
                if (mapped) {
                    setEditFormError('Corregí los errores antes de continuar.');
                    return;
                }
                setEditFormError(message);
                return;
            }

            setEditFormError(message);
        } finally {
            setUpdating(false);
        }
    };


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
                <strong>Informes del Sistema:</strong>
                {isAdmin
                    ? ' Estás viendo los informes de todos los terapeutas. Como administrador, podés eliminar cualquier informe.'
                    : ' Estás viendo los informes de tus pacientes. Solo podés eliminar los informes que creaste vos.'}
            </Alert>

            <Card className="mb-4">
                <Card.Body>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                        <Button
                            variant="link"
                            className="p-0 text-decoration-none d-flex align-items-center"
                            onClick={() => setFiltersExpanded(!filtersExpanded)}
                            style={{ color: 'var(--harmos-primary)', fontWeight: 600 }}
                        >
                            <FaFilter className="me-2" />
                            Filtros
                            {filtersExpanded ? <FaChevronUp className="ms-2" /> : <FaChevronDown className="ms-2" />}
                        </Button>
                        <div className="d-flex gap-2">
                            <Button 
                                variant="outline-secondary"
                                className="text-nowrap"
                                size="sm"
                                onClick={clearFilters}
                            >
                                Limpiar Filtros
                            </Button>
                            <Button 
                                className="create-button"
                                onClick={openCreateModal}
                                disabled={!canCreateReport}
                            >
                                <FaPlus className="me-2" />
                                Nuevo Informe
                            </Button>
                        </div>
                    </div>
                    {missingSpecialty && (
                        <Alert variant="info" className="py-2 mb-3">
                            Para cargar informes necesitás una especialidad. Pedile a la administración que te asigne una.
                        </Alert>
                    )}
                    <Collapse in={filtersExpanded}>
                        <div>
                            <Row>
                        <Col md={3}>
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
                        </Col>
                        <Col md={3}>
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
                        </Col>
                        <Col md={3}>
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
                        </Col>
                        <Col md={3}>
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
                        </Col>
                    </Row>
                        </div>
                    </Collapse>
                </Card.Body>
            </Card>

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
                                            <td className="date-text">{formatDate(report.date)}</td>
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

            <Modal show={showCreateModal} onHide={handleCloseCreateModal} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Nuevo Informe</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleCreateReport}>
                    <Modal.Body>
                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Título</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder="Título del informe"
                                        value={newReport.title}
                                        maxLength={255}
                                        onChange={handleTitleChange}
                                        onBlur={handleTitleBlur}
                                        style={titleTouched && titleError ? { 
                                            border: '2px solid #d00', 
                                            background: '#fff6f6' 
                                        } : {}}
                                        className={titleTouched && titleError ? 'error-input' : ''}
                                    />
                                    <div className="d-flex justify-content-between">
                                        <div>
                                            {titleTouched && titleError && (
                                                <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                                    <FaExclamationCircle className="me-1" /> {titleError}
                                                </div>
                                            )}
                                        </div>
                                        <Form.Text className="text-muted">
                                            {newReport.title.length}/255 caracteres
                                        </Form.Text>
                                    </div>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Paciente</Form.Label>
                                    <Form.Select
                                        value={newReport.patientId}
                                        onChange={handlePatientChange}
                                        onBlur={handlePatientBlur}
                                        style={patientTouched && patientError ? { 
                                            border: '2px solid #d00', 
                                            background: '#fff6f6' 
                                        } : {}}
                                        className={patientTouched && patientError ? 'error-input' : ''}
                                    >
                                        <option value="">Seleccionar paciente</option>
                                        {patients.map(patient => (
                                            <option key={patient.id} value={patient.id}>
                                                {`${patient.firstName} ${patient.lastName}`}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    {patientTouched && patientError && (
                                        <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                            <FaExclamationCircle className="me-1" /> {patientError}
                                        </div>
                                    )}
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Especialidad</Form.Label>
                                    {!isAdmin ? (
                                        <Form.Control plaintext readOnly value={ownSpecialty?.name || ''} />
                                    ) : (
                                        <Form.Select
                                            value={newReport.specialtyId}
                                            onChange={handleSpecialtyChange}
                                            onBlur={handleSpecialtyBlur}
                                            style={specialtyTouched && specialtyError ? { 
                                                border: '2px solid #d00', 
                                                background: '#fff6f6' 
                                            } : {}}
                                            className={specialtyTouched && specialtyError ? 'error-input' : ''}
                                        >
                                            <option value="">Seleccionar especialidad</option>
                                            {specialties.map(specialty => (
                                                <option key={specialty.id} value={specialty.id}>
                                                    {specialty.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    )}
                                    {specialtyTouched && specialtyError && (
                                        <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                            <FaExclamationCircle className="me-1" /> {specialtyError}
                                        </div>
                                    )}
                                </Form.Group>
                            </Col>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Archivo</Form.Label>
                                    <Form.Control
                                        type="file"
                                        onChange={handleFileChange}
                                        onBlur={handleFileBlur}
                                        accept={REPORT_ACCEPT_ATTR}
                                        style={fileTouched && fileError ? {
                                            border: '2px solid #d00',
                                            background: '#fff6f6'
                                        } : {}}
                                        className={fileTouched && fileError ? 'error-input' : ''}
                                    />
                                    <div>
                                        {fileTouched && fileError && (
                                            <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                                <FaExclamationCircle className="me-1" /> {fileError}
                                            </div>
                                        )}
                                        <Form.Text className="text-muted">
                                            Formatos permitidos: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, TXT, JPG, PNG. Máximo 25MB.
                                            {newReport.file && (
                                                <><br/>Archivo seleccionado: {newReport.file.name} ({(newReport.file.size / 1024 / 1024).toFixed(2)} MB)</>
                                            )}
                                        </Form.Text>
                                    </div>
                                </Form.Group>
                            </Col>
                        </Row>
                        
                        {formError && (
                            <Alert variant="danger" className="d-flex align-items-center">
                                <FaExclamationCircle className="me-2" />
                                <div style={{ whiteSpace: 'pre-line' }}>{formError}</div>
                            </Alert>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseCreateModal}>
                            Cancelar
                        </Button>
                        <Button
                            variant="primary"
                            type="submit"
                            disabled={creating || (titleTouched && titleError) || (patientTouched && patientError) ||
                                     (specialtyTouched && specialtyError) || (fileTouched && fileError)}
                        >
                            {creating ? <><Spinner as="span" animation="border" size="sm" className="me-2" />Creando...</> : 'Crear Informe'}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            <Modal show={showEditModal} onHide={handleCloseEditModal} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Editar Informe</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleUpdateReport}>
                    <Modal.Body>
                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Título</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder="Título del informe"
                                        value={editReport.title}
                                        maxLength={255}
                                        onChange={handleEditTitleChange}
                                        onBlur={handleEditTitleBlur}
                                        style={editTitleTouched && editTitleError ? { 
                                            border: '2px solid #d00', 
                                            background: '#fff6f6' 
                                        } : {}}
                                        className={editTitleTouched && editTitleError ? 'error-input' : ''}
                                    />
                                    <div className="d-flex justify-content-between">
                                        <div>
                                            {editTitleTouched && editTitleError && (
                                                <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                                    <FaExclamationCircle className="me-1" /> {editTitleError}
                                                </div>
                                            )}
                                        </div>
                                        <Form.Text className="text-muted">
                                            {editReport.title.length}/255 caracteres
                                        </Form.Text>
                                    </div>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Paciente</Form.Label>
                                    <Form.Select
                                        value={editReport.patientId}
                                        onChange={handleEditPatientChange}
                                        onBlur={handleEditPatientBlur}
                                        style={editPatientTouched && editPatientError ? { 
                                            border: '2px solid #d00', 
                                            background: '#fff6f6' 
                                        } : {}}
                                        className={editPatientTouched && editPatientError ? 'error-input' : ''}
                                    >
                                        <option value="">Seleccionar paciente</option>
                                        {patients.map(patient => (
                                            <option key={patient.id} value={patient.id}>
                                                {`${patient.firstName} ${patient.lastName}`}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    {editPatientTouched && editPatientError && (
                                        <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                            <FaExclamationCircle className="me-1" /> {editPatientError}
                                        </div>
                                    )}
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Especialidad</Form.Label>
                                    {!isAdmin ? (
                                        <Form.Control plaintext readOnly value={selectedReport?.specialty?.name || ''} />
                                    ) : (
                                        <Form.Select
                                            value={editReport.specialtyId}
                                            onChange={handleEditSpecialtyChange}
                                            onBlur={handleEditSpecialtyBlur}
                                            style={editSpecialtyTouched && editSpecialtyError ? { 
                                                border: '2px solid #d00', 
                                                background: '#fff6f6' 
                                            } : {}}
                                            className={editSpecialtyTouched && editSpecialtyError ? 'error-input' : ''}
                                        >
                                            <option value="">Seleccionar especialidad</option>
                                            {specialties.map(specialty => (
                                                <option key={specialty.id} value={specialty.id}>
                                                    {specialty.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    )}
                                    {editSpecialtyTouched && editSpecialtyError && (
                                        <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                            <FaExclamationCircle className="me-1" /> {editSpecialtyError}
                                        </div>
                                    )}
                                </Form.Group>
                            </Col>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Archivo (opcional)</Form.Label>
                                    <Form.Control
                                        type="file"
                                        onChange={handleEditFileChange}
                                        onBlur={handleEditFileBlur}
                                        accept={REPORT_ACCEPT_ATTR}
                                        style={editFileTouched && editFileError ? {
                                            border: '2px solid #d00',
                                            background: '#fff6f6'
                                        } : {}}
                                        className={editFileTouched && editFileError ? 'error-input' : ''}
                                    />
                                    <div>
                                        {editFileTouched && editFileError && (
                                            <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                                <FaExclamationCircle className="me-1" /> {editFileError}
                                            </div>
                                        )}
                                        <Form.Text className="text-muted">
                                            Formatos permitidos: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, TXT, JPG, PNG. Máximo 25MB.
                                            {editReport.file && (
                                                <><br/>Archivo seleccionado: {editReport.file.name} ({(editReport.file.size / 1024 / 1024).toFixed(2)} MB)</>
                                            )}
                                            {selectedReport && selectedReport.file && !editReport.file && (
                                                <><br/>Archivo actual: {selectedReport.file.filename}</>
                                            )}
                                        </Form.Text>
                                    </div>
                                </Form.Group>
                            </Col>
                        </Row>
                        
                        {editFormError && (
                            <Alert variant="danger" className="d-flex align-items-center">
                                <FaExclamationCircle className="me-2" />
                                <div style={{ whiteSpace: 'pre-line' }}>{editFormError}</div>
                            </Alert>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseEditModal}>
                            Cancelar
                        </Button>
                        <Button
                            variant="primary"
                            type="submit"
                            disabled={updating || (editTitleTouched && editTitleError) || (editPatientTouched && editPatientError) ||
                                     (editSpecialtyTouched && editSpecialtyError) || (editFileTouched && editFileError)}
                        >
                            {updating ? <><Spinner as="span" animation="border" size="sm" className="me-2" />Actualizando...</> : 'Actualizar Informe'}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Detalles del Informe</Modal.Title>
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
                                        Ver Archivo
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

            <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>Confirmar Eliminación</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p>¿Seguro que querés eliminar el informe "{selectedReport?.title}"?</p>
                    <Alert variant="warning">
                        <strong>Advertencia:</strong> Esta acción no se puede deshacer. El archivo asociado también será eliminado.
                    </Alert>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowDeleteModal(false)} disabled={deleting}>
                        Cancelar
                    </Button>
                    <Button variant="danger" onClick={handleDeleteReport} disabled={deleting}>
                        {deleting ? <><Spinner as="span" animation="border" size="sm" className="me-2" />Eliminando...</> : 'Eliminar'}
                    </Button>
                </Modal.Footer>
            </Modal>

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