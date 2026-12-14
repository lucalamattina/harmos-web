import React, { useState, useEffect, useCallback, useContext } from 'react';
import { Button, Form, Modal, Container, Table, InputGroup, Row, Col, Spinner, Card, Badge, Alert, Collapse, OverlayTrigger, Tooltip } from "react-bootstrap";
import { FaExclamationCircle, FaPlus, FaChevronDown, FaChevronUp, FaTrash, FaEye, FaDownload, FaFile, FaFileAlt, FaFilter, FaEdit, FaTimes } from 'react-icons/fa';
import api from '../../api/api';
import { parseApiError, isForbiddenError, PERMISSION_DENIED_MESSAGE } from '../../utils/apiErrors';
import { AuthContext } from '../../context/AuthContext';
import { useMobileDetection, useCardLayout } from '../../hooks/useMobileDetection';
import { formatDate, formatShortDate } from '../../utils/dateUtils';
import FileViewer from '../FileViewer/FileViewer';
import { MineChip, MineChipField, MineLink } from '../MineFilter/MineFilter';
import { fetchReportFile, toViewerData, triggerDownload } from '../../utils/reportFiles';
import './Patients.css';
import Pagination from '../Pagination/Pagination';
import { MobileCard, MobileCardActions, MobileCardList, MoreActionsMenu } from '../MobileCards/MobileCards';

const PATIENT_STATUS = {
    ACTIVE: { label: 'Activo', variant: 'success' },
    INACTIVE: { label: 'Inactivo', variant: 'danger' },
    DISCHARGED: { label: 'Dado de alta', variant: 'info' },
    PENDING: { label: 'Pendiente', variant: 'warning' },
    REFERRED: { label: 'Derivado', variant: 'primary' },
};

const statusVariant = (status) => PATIENT_STATUS[status]?.variant || 'secondary';
const statusLabel = (status) => PATIENT_STATUS[status]?.label || status;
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
    const [showNew, setShowNew] = useState(false);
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
    const [newPatient, setNewPatient] = useState({
        firstName: "",
        lastName: "",
        phone: "",
        status: "ACTIVE",
        doctorIds: [],
        doctorSpecialties: []
    });
    const [showAddDoctor, setShowAddDoctor] = useState(false);
    const [selectedDoctors, setSelectedDoctors] = useState([]);
    
    const [currentPage, setCurrentPage] = useState(0);
    const [pageSize] = useState(10);
    const [totalPages, setTotalPages] = useState(0);

    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [confirmMessage, setConfirmMessage] = useState('');
    const [onConfirm, setOnConfirm] = useState(() => () => {});

    const [firstNameError, setFirstNameError] = useState('');
    const [lastNameError, setLastNameError] = useState('');
    const [phoneError, setPhoneError] = useState('');
    const [firstNameTouched, setFirstNameTouched] = useState(false);
    const [lastNameTouched, setLastNameTouched] = useState(false);
    const [phoneTouched, setPhoneTouched] = useState(false);
    const [formError, setFormError] = useState('');
    // Field errors returned by the backend (400 with { errors: { field: msg } }).
    const [serverFieldErrors, setServerFieldErrors] = useState({});
    const [saving, setSaving] = useState(false);

    const [showEdit, setShowEdit] = useState(false);
    const [editPatient, setEditPatient] = useState({
        id: null,
        firstName: "",
        lastName: "",
        phone: "",
        status: "ACTIVE"
    });
    const [editAssignedDoctors, setEditAssignedDoctors] = useState([]);
    const [editOriginalDoctorIds, setEditOriginalDoctorIds] = useState([]);
    const [editDoctorsToAdd, setEditDoctorsToAdd] = useState([]);
    const [editDoctorSearchTerm, setEditDoctorSearchTerm] = useState('');
    const [editDoctorSpecialty, setEditDoctorSpecialty] = useState('');
    const [editSaving, setEditSaving] = useState(false);
    const [editFormError, setEditFormError] = useState('');
    const [editFirstNameError, setEditFirstNameError] = useState('');
    const [editLastNameError, setEditLastNameError] = useState('');
    const [editPhoneError, setEditPhoneError] = useState('');
    const [editFirstNameTouched, setEditFirstNameTouched] = useState(false);
    const [editLastNameTouched, setEditLastNameTouched] = useState(false);
    const [editPhoneTouched, setEditPhoneTouched] = useState(false);
    // Field errors returned by the backend for the edit form.
    const [editServerFieldErrors, setEditServerFieldErrors] = useState({});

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
        label: isMobile ? 'Mis pacientes' : `${currentUser?.name || 'Mis pacientes'} (vos)`,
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
        if (showNew || showDetails || showEdit) {
            api.get('/api/specialties')
                .then(res => setSpecialties(res.data))
                .catch(() => setSpecialties([]));

            fetchDoctors();
        }
    }, [showNew, showDetails, showEdit, fetchDoctors]);

    useEffect(() => {
        if (showNew || showDetails || showEdit) {
            fetchDoctors();
        }
    }, [fetchDoctors, showNew, showDetails, showEdit]);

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

    const handleCloseNew = () => {
        setShowNew(false);
        setNewPatient({
            firstName: "",
            lastName: "",
            phone: "",
            status: "ACTIVE",
            doctorIds: [],
            doctorSpecialties: []
        });
        setDoctorSearchTerm('');
        setDoctorSpecialty('');
        clearFormErrors();
    };

    const handleSave = async () => {
        // The button is already hidden for non-admins; this guards direct calls.
        if (!isAdmin) {
            setFormError('Solo los administradores pueden crear pacientes');
            return;
        }

        setFormError('');
        setServerFieldErrors({});

        setFirstNameTouched(true);
        setLastNameTouched(true);
        setPhoneTouched(true);

        const firstNameErr = validateFirstName(newPatient.firstName);
        const lastNameErr = validateLastName(newPatient.lastName);
        const phoneErr = validatePhone(newPatient.phone);

        setFirstNameError(firstNameErr);
        setLastNameError(lastNameErr);
        setPhoneError(phoneErr);

        if (firstNameErr || lastNameErr || phoneErr) {
            setFormError('Corregí los errores antes de continuar.');
            return;
        }

        setSaving(true);
        try {
            await api.post('/api/patients', newPatient);
            await fetchPatients();
            setShowNew(false);
            setNewPatient({
                firstName: "",
                lastName: "",
                phone: "",
                status: "ACTIVE",
                doctorIds: [],
                doctorSpecialties: []
            });
            clearFormErrors();
        } catch (err) {
            console.error('Error al guardar el paciente:', err);
            const { fieldErrors, message, status } = parseApiError(err, 'Error al guardar el paciente');
            if (isForbiddenError(err)) {
                setServerFieldErrors({});
                setFormError(PERMISSION_DENIED_MESSAGE);
                return;
            }
            if (status === 400 && fieldErrors && Object.keys(fieldErrors).length > 0) {
                setServerFieldErrors(fieldErrors);
                setFormError('Corregí los errores indicados.');
                return;
            }
            setServerFieldErrors({});
            setFormError(message);
        } finally {
            setSaving(false);
        }
    };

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
    };

    const showConfirmation = (message, onConfirmAction) => {
        setConfirmMessage(message);
        setOnConfirm(() => onConfirmAction);
        setShowConfirmModal(true);
    };

    const handleDeletePatient = (patient) => {
        if (!isAdmin) {
            setActionError(PERMISSION_DENIED_MESSAGE);
            return;
        }

        showConfirmation('¿Seguro que querés eliminar este paciente?', async () => {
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
        });
    };

    const handleOpenEdit = async (patient) => {
        if (!isAdmin) {
            setActionError(PERMISSION_DENIED_MESSAGE);
            return;
        }

        try {
            const response = await api.get(`/api/patients/${patient.id}`);
            const patientData = response.data;

            setEditPatient({
                id: patientData.id,
                firstName: patientData.firstName || "",
                lastName: patientData.lastName || "",
                phone: patientData.phone || "",
                status: patientData.status || "ACTIVE"
            });

            const assigned = Array.isArray(patientData.doctors) ? patientData.doctors : [];
            setEditAssignedDoctors(assigned);
            setEditOriginalDoctorIds(assigned.map(d => d.id));
            setEditDoctorsToAdd([]);
            setEditDoctorSearchTerm('');
            setEditDoctorSpecialty('');
            clearEditFormErrors();
            setShowEdit(true);
        } catch (err) {
            setError('Error al cargar los datos del paciente para editar');
        }
    };

    const handleCloseEdit = () => {
        setShowEdit(false);
        setEditPatient({
            id: null,
            firstName: "",
            lastName: "",
            phone: "",
            status: "ACTIVE"
        });
        setEditAssignedDoctors([]);
        setEditOriginalDoctorIds([]);
        setEditDoctorsToAdd([]);
        setEditDoctorSearchTerm('');
        setEditDoctorSpecialty('');
        clearEditFormErrors();
    };

    // Removes a therapist locally; the change is applied on save.
    const handleRemoveAssignedDoctor = (doctorId) => {
        setEditAssignedDoctors(prev => prev.filter(d => d.id !== doctorId));
    };

    const toggleDoctorToAdd = (doctorId) => {
        setEditDoctorsToAdd(prev =>
            prev.includes(doctorId)
                ? prev.filter(id => id !== doctorId)
                : [...prev, doctorId]
        );
    };

    const handleEditSave = async () => {
        if (!isAdmin) {
            setEditFormError(PERMISSION_DENIED_MESSAGE);
            return;
        }

        setEditFormError('');
        setEditServerFieldErrors({});

        setEditFirstNameTouched(true);
        setEditLastNameTouched(true);
        setEditPhoneTouched(true);

        const firstNameErr = validateFirstName(editPatient.firstName);
        const lastNameErr = validateLastName(editPatient.lastName);
        const phoneErr = validatePhone(editPatient.phone);

        setEditFirstNameError(firstNameErr);
        setEditLastNameError(lastNameErr);
        setEditPhoneError(phoneErr);

        if (firstNameErr || lastNameErr || phoneErr) {
            setEditFormError('Corregí los errores antes de continuar.');
            return;
        }

        setEditSaving(true);
        try {
            await api.put(`/api/patients/${editPatient.id}`, {
                firstName: editPatient.firstName,
                lastName: editPatient.lastName,
                phone: editPatient.phone,
                status: editPatient.status
            });

            const currentAssignedIds = editAssignedDoctors.map(d => d.id);
            const doctorsToRemove = editOriginalDoctorIds.filter(
                id => !currentAssignedIds.includes(id)
            );

            await Promise.all(
                doctorsToRemove.map(doctorId =>
                    api.delete(`/api/patients/${editPatient.id}/doctors/${doctorId}`)
                )
            );

            await Promise.all(
                editDoctorsToAdd.map(doctorId =>
                    api.post(`/api/patients/${editPatient.id}/doctors/${doctorId}`)
                )
            );

            await fetchPatients();
            handleCloseEdit();
        } catch (err) {
            console.error('Error al actualizar el paciente:', err);
            const { fieldErrors, message, status } = parseApiError(err, 'Error al actualizar el paciente');
            if (status === 404) {
                setEditServerFieldErrors({});
                setEditFormError('El paciente ya no existe. Actualizando lista...');
                await fetchPatients();
                handleCloseEdit();
                return;
            }
            if (isForbiddenError(err)) {
                setEditServerFieldErrors({});
                setEditFormError(PERMISSION_DENIED_MESSAGE);
                return;
            }
            if (status === 400 && fieldErrors && Object.keys(fieldErrors).length > 0) {
                setEditServerFieldErrors(fieldErrors);
                setEditFormError('Corregí los errores indicados.');
                return;
            }
            setEditServerFieldErrors({});
            setEditFormError(message);
        } finally {
            setEditSaving(false);
        }
    };

    const handleEditFirstNameChange = (e) => {
        const value = e.target.value;
        setEditPatient(prev => ({ ...prev, firstName: value }));
        if (editFirstNameTouched) {
            setEditFirstNameError(validateFirstName(value));
        }
        if (editFormError) setEditFormError('');
        if (editServerFieldErrors.firstName) {
            setEditServerFieldErrors(prev => { const { firstName, ...rest } = prev; return rest; });
        }
    };

    const handleEditLastNameChange = (e) => {
        const value = e.target.value;
        setEditPatient(prev => ({ ...prev, lastName: value }));
        if (editLastNameTouched) {
            setEditLastNameError(validateLastName(value));
        }
        if (editFormError) setEditFormError('');
        if (editServerFieldErrors.lastName) {
            setEditServerFieldErrors(prev => { const { lastName, ...rest } = prev; return rest; });
        }
    };

    const handleEditPhoneChange = (e) => {
        const value = e.target.value;
        setEditPatient(prev => ({ ...prev, phone: value }));
        if (editPhoneTouched) {
            setEditPhoneError(validatePhone(value));
        }
        if (editFormError) setEditFormError('');
        if (editServerFieldErrors.phone) {
            setEditServerFieldErrors(prev => { const { phone, ...rest } = prev; return rest; });
        }
    };

    const handleEditFirstNameBlur = () => {
        setEditFirstNameTouched(true);
        setEditFirstNameError(validateFirstName(editPatient.firstName));
    };

    const handleEditLastNameBlur = () => {
        setEditLastNameTouched(true);
        setEditLastNameError(validateLastName(editPatient.lastName));
    };

    const handleEditPhoneBlur = () => {
        setEditPhoneTouched(true);
        setEditPhoneError(validatePhone(editPatient.phone));
    };

    const clearEditFormErrors = () => {
        setEditFirstNameError('');
        setEditLastNameError('');
        setEditPhoneError('');
        setEditFormError('');
        setEditServerFieldErrors({});
        setEditFirstNameTouched(false);
        setEditLastNameTouched(false);
        setEditPhoneTouched(false);
    };

    const validateFirstName = (value) => {
        if (!value || value.trim().length === 0) {
            return 'El nombre es obligatorio.';
        }
        if (value.trim().length < 2) {
            return 'El nombre debe tener al menos 2 caracteres.';
        }
        if (value.length > 50) {
            return 'El nombre no puede exceder 50 caracteres.';
        }
        return '';
    };

    const validateLastName = (value) => {
        if (!value || value.trim().length === 0) {
            return 'El apellido es obligatorio.';
        }
        if (value.trim().length < 2) {
            return 'El apellido debe tener al menos 2 caracteres.';
        }
        if (value.length > 50) {
            return 'El apellido no puede exceder 50 caracteres.';
        }
        return '';
    };

    const validatePhone = (value) => {
        if (!value || value.trim().length === 0) {
            return 'El teléfono es obligatorio.';
        }
        const phoneRegex = /^[\d\s\-()+ ]{7,20}$/;
        if (!phoneRegex.test(value.trim())) {
            return 'Ingresá un número de teléfono válido (7-20 dígitos).';
        }
        return '';
    };

    const handleFirstNameChange = (e) => {
        const value = e.target.value;
        setNewPatient(prev => ({ ...prev, firstName: value }));
        if (firstNameTouched) {
            setFirstNameError(validateFirstName(value));
        }
        if (formError) setFormError('');
        if (serverFieldErrors.firstName) {
            setServerFieldErrors(prev => { const { firstName, ...rest } = prev; return rest; });
        }
    };

    const handleLastNameChange = (e) => {
        const value = e.target.value;
        setNewPatient(prev => ({ ...prev, lastName: value }));
        if (lastNameTouched) {
            setLastNameError(validateLastName(value));
        }
        if (formError) setFormError('');
        if (serverFieldErrors.lastName) {
            setServerFieldErrors(prev => { const { lastName, ...rest } = prev; return rest; });
        }
    };

    const handlePhoneChange = (e) => {
        const value = e.target.value;
        setNewPatient(prev => ({ ...prev, phone: value }));
        if (phoneTouched) {
            setPhoneError(validatePhone(value));
        }
        if (formError) setFormError('');
        if (serverFieldErrors.phone) {
            setServerFieldErrors(prev => { const { phone, ...rest } = prev; return rest; });
        }
    };

    const handleFirstNameBlur = () => {
        setFirstNameTouched(true);
        setFirstNameError(validateFirstName(newPatient.firstName));
    };

    const handleLastNameBlur = () => {
        setLastNameTouched(true);
        setLastNameError(validateLastName(newPatient.lastName));
    };

    const handlePhoneBlur = () => {
        setPhoneTouched(true);
        setPhoneError(validatePhone(newPatient.phone));
    };

    const clearFormErrors = () => {
        setFirstNameError('');
        setLastNameError('');
        setPhoneError('');
        setFormError('');
        setServerFieldErrors({});
        setFirstNameTouched(false);
        setLastNameTouched(false);
        setPhoneTouched(false);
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
                            {!filtersExpanded && activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                            {filtersExpanded ? <FaChevronUp className="ms-2" /> : <FaChevronDown className="ms-2" />}
                        </Button>
                        <div className="d-flex gap-2">
                            <Button 
                                variant="outline-secondary"
                                className="text-nowrap"
                                size="sm"
                                onClick={() => {
                                    setSearchTerm('');
                                    setDoctorFilterTerm('');
                                    setOnlyMine(false);
                                    setSelectedSpecialty('');
                                    setSelectedStatus('');
                                    setCurrentPage(0);
                                }}
                            >
                                Limpiar Filtros
                            </Button>
                            {isAdmin && (
                                <Button 
                                    className="create-button"
                                    onClick={() => setShowNew(true)}
                                >
                                    <FaPlus className="me-2" />
                                    Nuevo Paciente
                                </Button>
                            )}
                        </div>
                    </div>
                    {showMineChip && !filtersExpanded && (
                        <div className="mb-1"><MineChip {...mineChipProps} /></div>
                    )}
                    <Collapse in={filtersExpanded}>
                        <div>
                            <Row>
                        <Col md={3}>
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
                        </Col>
                        <Col md={3}>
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
                        </Col>
                        <Col md={3}>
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
                        </Col>
                        <Col md={3}>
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
                        </Col>
                    </Row>
                        </div>
                    </Collapse>
                </Card.Body>
            </Card>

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
                            : 'Detalles del Paciente'}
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
                                        Terapeutas Asignados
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
                                            Agregar Terapeuta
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
                                                    <td className="date-text">{formatDate(report.date)}</td>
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

            <Modal show={isAdmin && showAddDoctor} onHide={handleCloseAddDoctor} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Agregar Terapeutas</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Row className="mb-2">
                            <Col md={6}>
                                <InputGroup>
                                    <InputGroup.Text>
                                        <i className="bi bi-search"></i>
                                    </InputGroup.Text>
                                    <Form.Control
                                        type="text"
                                        placeholder="Buscar terapeuta por nombre..."
                                        value={doctorSearchTerm}
                                        onChange={e => setDoctorSearchTerm(e.target.value)}
                                    />
                                </InputGroup>
                            </Col>
                            <Col md={6}>
                                <Form.Select
                                    value={doctorSpecialty}
                                    onChange={e => setDoctorSpecialty(e.target.value)}
                                >
                                    <option value="">Todas las especialidades</option>
                                    {specialties.map(specialty => (
                                        <option key={specialty.id} value={specialty.name}>
                                            {specialty.name}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Col>
                        </Row>
                        <div className="doctors-list" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                            <Table striped bordered hover size="sm">
                                <thead>
                                    <tr>
                                        <th>Seleccionar</th>
                                        <th>Nombre</th>
                                        <th>Especialidades</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {doctors.map(doctor => (
                                        <tr key={doctor.id}
                                            className={selectedDoctors.includes(doctor.id) ? 'table-primary' : ''}
                                            onClick={() => {
                                                if (selectedDoctors.includes(doctor.id)) {
                                                    setSelectedDoctors(prev => prev.filter(id => id !== doctor.id));
                                                } else {
                                                    setSelectedDoctors(prev => [...prev, doctor.id]);
                                                }
                                            }}
                                            style={{ cursor: 'pointer' }}
                                        >
                                            <td>
                                                <Form.Check
                                                    type="checkbox"
                                                    checked={selectedDoctors.includes(doctor.id)}
                                                    onChange={() => {}}
                                                />
                                            </td>
                                            <td>{doctor.name}</td>
                                            <td>{doctor.specialty || ''}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </div>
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
                    <Button variant="primary" onClick={handleAddDoctors}>
                        Agregar Terapeutas Seleccionados
                    </Button>
                </Modal.Footer>
            </Modal>

            <Modal show={isAdmin && showNew} onHide={handleCloseNew} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Crear Paciente</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Row className="mb-4">
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Nombre</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder="Nombre del paciente"
                                        value={newPatient.firstName}
                                        maxLength={50}
                                        onChange={handleFirstNameChange}
                                        onBlur={handleFirstNameBlur}
                                        style={firstNameTouched && firstNameError ? { 
                                            border: '2px solid #d00', 
                                            background: '#fff6f6' 
                                        } : {}}
                                        className={firstNameTouched && firstNameError ? 'error-input' : ''}
                                    />
                                    <div className="d-flex justify-content-between">
                                        <div>
                                            {firstNameTouched && firstNameError && (
                                                <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                                    <FaExclamationCircle className="me-1" /> {firstNameError}
                                                </div>
                                            )}
                                            {serverFieldErrors.firstName && (
                                                <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                                    <FaExclamationCircle className="me-1" /> {serverFieldErrors.firstName}
                                                </div>
                                            )}
                                        </div>
                                        <Form.Text className="text-muted">
                                            {newPatient.firstName.length}/50 caracteres
                                        </Form.Text>
                                    </div>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Apellido</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder="Apellido del paciente"
                                        value={newPatient.lastName}
                                        maxLength={50}
                                        onChange={handleLastNameChange}
                                        onBlur={handleLastNameBlur}
                                        style={lastNameTouched && lastNameError ? { 
                                            border: '2px solid #d00', 
                                            background: '#fff6f6' 
                                        } : {}}
                                        className={lastNameTouched && lastNameError ? 'error-input' : ''}
                                    />
                                    <div className="d-flex justify-content-between">
                                        <div>
                                            {lastNameTouched && lastNameError && (
                                                <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                                    <FaExclamationCircle className="me-1" /> {lastNameError}
                                                </div>
                                            )}
                                            {serverFieldErrors.lastName && (
                                                <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                                    <FaExclamationCircle className="me-1" /> {serverFieldErrors.lastName}
                                                </div>
                                            )}
                                        </div>
                                        <Form.Text className="text-muted">
                                            {newPatient.lastName.length}/50 caracteres
                                        </Form.Text>
                                    </div>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Teléfono</Form.Label>
                                    <Form.Control
                                        type="tel"
                                        placeholder="Número de teléfono"
                                        value={newPatient.phone}
                                        maxLength={20}
                                        onChange={handlePhoneChange}
                                        onBlur={handlePhoneBlur}
                                        style={phoneTouched && phoneError ? { 
                                            border: '2px solid #d00', 
                                            background: '#fff6f6' 
                                        } : {}}
                                        className={phoneTouched && phoneError ? 'error-input' : ''}
                                    />
                                    {phoneTouched && phoneError && (
                                        <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                            <FaExclamationCircle className="me-1" /> {phoneError}
                                        </div>
                                    )}
                                    {serverFieldErrors.phone && (
                                        <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                            <FaExclamationCircle className="me-1" /> {serverFieldErrors.phone}
                                        </div>
                                    )}
                                    <Form.Text className="text-muted">
                                        Con código de área, por ejemplo 11-4455-1023.
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        </Row>

                        {serverFieldErrors.status && (
                            <Alert variant="danger" className="d-flex align-items-center">
                                <FaExclamationCircle className="me-2" />
                                <div>{serverFieldErrors.status}</div>
                            </Alert>
                        )}

                        <Form.Group>
                            <Form.Label data-optional>Seleccionar Terapeuta</Form.Label>
                            <Row className="mb-2">
                                <Col md={6}>
                                    <InputGroup>
                                        <InputGroup.Text>
                                            <i className="bi bi-search"></i>
                                        </InputGroup.Text>
                                        <Form.Control
                                            type="text"
                                            placeholder="Buscar terapeuta por nombre..."
                                            value={doctorSearchTerm}
                                            onChange={e => setDoctorSearchTerm(e.target.value)}
                                        />
                                    </InputGroup>
                                </Col>
                                <Col md={6}>
                                    <Form.Select
                                        value={doctorSpecialty}
                                        onChange={e => setDoctorSpecialty(e.target.value)}
                                    >
                                        <option value="">Todas las especialidades</option>
                                        {specialties.map(specialty => (
                                            <option key={specialty.id} value={specialty.name}>
                                                {specialty.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Col>
                            </Row>
                            <div className="doctors-list" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                <Table striped bordered hover size="sm">
                                    <thead>
                                        <tr>
                                            <th>Seleccionar</th>
                                            <th>Nombre</th>
                                            <th>Especialidades</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {doctors.map(doctor => (
                                            <tr key={doctor.id}
                                                className={newPatient.doctorIds.includes(doctor.id) ? 'table-primary' : ''}
                                                onClick={() => {
                                                    if (newPatient.doctorIds.includes(doctor.id)) {
                                                        setNewPatient(prev => ({
                                                            ...prev,
                                                            doctorIds: prev.doctorIds.filter((id) => id !== doctor.id)
                                                        }));
                                                    } else {
                                                        setNewPatient(prev => ({
                                                            ...prev,
                                                            doctorIds: [...prev.doctorIds, doctor.id]
                                                        }));
                                                    }
                                                }}
                                            >
                                                <td>
                                                    <Form.Check
                                                        type="checkbox"
                                                        checked={newPatient.doctorIds.includes(doctor.id)}
                                                        onChange={() => {}}
                                                    />
                                                </td>
                                                <td>{doctor.name}</td>
                                                <td>{doctor.specialty || ''}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>
                        </Form.Group>
                        
                        {formError && (
                            <Alert variant="danger" className="d-flex align-items-center">
                                <FaExclamationCircle className="me-2" />
                                <div style={{ whiteSpace: 'pre-line' }}>{formError}</div>
                            </Alert>
                        )}
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={handleCloseNew} disabled={saving}>
                        Cancelar
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleSave}
                        disabled={saving || (firstNameTouched && firstNameError) || (lastNameTouched && lastNameError) || (phoneTouched && phoneError)}
                    >
                        {saving ? <><span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Guardando...</> : 'Guardar Paciente'}
                    </Button>
                </Modal.Footer>
            </Modal>

            <Modal show={isAdmin && showEdit} onHide={handleCloseEdit} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Editar Paciente</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <h6 className="mb-3">
                            <i className="bi bi-person-badge me-2"></i>
                            Datos del paciente
                        </h6>
                        <Row className="mb-4">
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Nombre</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder="Nombre del paciente"
                                        value={editPatient.firstName}
                                        maxLength={50}
                                        onChange={handleEditFirstNameChange}
                                        onBlur={handleEditFirstNameBlur}
                                        style={editFirstNameTouched && editFirstNameError ? {
                                            border: '2px solid #d00',
                                            background: '#fff6f6'
                                        } : {}}
                                        className={editFirstNameTouched && editFirstNameError ? 'error-input' : ''}
                                    />
                                    <div className="d-flex justify-content-between">
                                        <div>
                                            {editFirstNameTouched && editFirstNameError && (
                                                <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                                    <FaExclamationCircle className="me-1" /> {editFirstNameError}
                                                </div>
                                            )}
                                            {editServerFieldErrors.firstName && (
                                                <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                                    <FaExclamationCircle className="me-1" /> {editServerFieldErrors.firstName}
                                                </div>
                                            )}
                                        </div>
                                        <Form.Text className="text-muted">
                                            {editPatient.firstName.length}/50 caracteres
                                        </Form.Text>
                                    </div>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Apellido</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder="Apellido del paciente"
                                        value={editPatient.lastName}
                                        maxLength={50}
                                        onChange={handleEditLastNameChange}
                                        onBlur={handleEditLastNameBlur}
                                        style={editLastNameTouched && editLastNameError ? {
                                            border: '2px solid #d00',
                                            background: '#fff6f6'
                                        } : {}}
                                        className={editLastNameTouched && editLastNameError ? 'error-input' : ''}
                                    />
                                    <div className="d-flex justify-content-between">
                                        <div>
                                            {editLastNameTouched && editLastNameError && (
                                                <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                                    <FaExclamationCircle className="me-1" /> {editLastNameError}
                                                </div>
                                            )}
                                            {editServerFieldErrors.lastName && (
                                                <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                                    <FaExclamationCircle className="me-1" /> {editServerFieldErrors.lastName}
                                                </div>
                                            )}
                                        </div>
                                        <Form.Text className="text-muted">
                                            {editPatient.lastName.length}/50 caracteres
                                        </Form.Text>
                                    </div>
                                </Form.Group>
                            </Col>
                            <Col md={6} className="mt-3">
                                <Form.Group>
                                    <Form.Label>Teléfono</Form.Label>
                                    <Form.Control
                                        type="tel"
                                        placeholder="Número de teléfono"
                                        value={editPatient.phone}
                                        maxLength={20}
                                        onChange={handleEditPhoneChange}
                                        onBlur={handleEditPhoneBlur}
                                        style={editPhoneTouched && editPhoneError ? {
                                            border: '2px solid #d00',
                                            background: '#fff6f6'
                                        } : {}}
                                        className={editPhoneTouched && editPhoneError ? 'error-input' : ''}
                                    />
                                    {editPhoneTouched && editPhoneError && (
                                        <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                            <FaExclamationCircle className="me-1" /> {editPhoneError}
                                        </div>
                                    )}
                                    {editServerFieldErrors.phone && (
                                        <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                            <FaExclamationCircle className="me-1" /> {editServerFieldErrors.phone}
                                        </div>
                                    )}
                                    <Form.Text className="text-muted">
                                        Con código de área, por ejemplo 11-4455-1023.
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                            <Col md={6} className="mt-3">
                                <Form.Group>
                                    <Form.Label>Estado</Form.Label>
                                    <Form.Select
                                        value={editPatient.status}
                                        onChange={(e) => setEditPatient(prev => ({ ...prev, status: e.target.value }))}
                                    >
                                        {statuses.length > 0 ? (
                                            statuses.map(status => (
                                                <option key={status} value={status}>
                                                    {status === 'ACTIVE' ? 'Activo' :
                                                     status === 'INACTIVE' ? 'Inactivo' :
                                                     status === 'DISCHARGED' ? 'Dado de alta' :
                                                     status === 'PENDING' ? 'Pendiente' :
                                                     status === 'REFERRED' ? 'Derivado' : status}
                                                </option>
                                            ))
                                        ) : (
                                            <>
                                                <option value="ACTIVE">Activo</option>
                                                <option value="INACTIVE">Inactivo</option>
                                                <option value="DISCHARGED">Dado de alta</option>
                                                <option value="PENDING">Pendiente</option>
                                                <option value="REFERRED">Derivado</option>
                                            </>
                                        )}
                                    </Form.Select>
                                    {editServerFieldErrors.status && (
                                        <div className="text-danger d-flex align-items-center mt-1" style={{ fontSize: '0.875rem' }}>
                                            <FaExclamationCircle className="me-1" /> {editServerFieldErrors.status}
                                        </div>
                                    )}
                                </Form.Group>
                            </Col>
                        </Row>

                        <hr />

                        <h6 className="mb-3">
                            <i className="bi bi-people me-2"></i>
                            Terapeutas asignados ({editAssignedDoctors.length})
                        </h6>
                        {editAssignedDoctors.length > 0 ? (
                            <div className="doctors-list mb-4">
                                {editAssignedDoctors.map(doctor => (
                                    <div key={doctor.id} className="doctor-item p-2 mb-2 border rounded">
                                        <div className="d-flex justify-content-between align-items-center">
                                            <div>
                                                <span className="fw-medium">{doctor.name}</span>
                                                {doctor.specialty && (
                                                    <div className="mt-1">
                                                        <span className="badge bg-info me-1">{doctor.specialty}</span>
                                                    </div>
                                                )}
                                            </div>
                                            <Button
                                                variant="outline-secondary"
                                                size="sm"
                                                onClick={() => handleRemoveAssignedDoctor(doctor.id)}
                                                title="Quitar terapeuta"
                                                aria-label={`Quitar a ${doctor.name}`}
                                            >
                                                <FaTimes aria-hidden="true" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-muted mb-4">
                                No hay terapeutas asignados actualmente.
                            </div>
                        )}

                        <hr />

                        <h6 className="mb-3">
                            <i className="bi bi-plus-circle me-2"></i>
                            Agregar nuevos terapeutas
                        </h6>
                        <Row className="mb-2">
                            <Col md={6}>
                                <InputGroup>
                                    <InputGroup.Text>
                                        <i className="bi bi-search"></i>
                                    </InputGroup.Text>
                                    <Form.Control
                                        type="text"
                                        placeholder="Buscar terapeuta por nombre..."
                                        value={editDoctorSearchTerm}
                                        onChange={e => {
                                            setEditDoctorSearchTerm(e.target.value);
                                            setDoctorSearchTerm(e.target.value);
                                        }}
                                    />
                                </InputGroup>
                            </Col>
                            <Col md={6}>
                                <Form.Select
                                    value={editDoctorSpecialty}
                                    onChange={e => {
                                        setEditDoctorSpecialty(e.target.value);
                                        setDoctorSpecialty(e.target.value);
                                    }}
                                >
                                    <option value="">Todas las especialidades</option>
                                    {specialties.map(specialty => (
                                        <option key={specialty.id} value={specialty.name}>
                                            {specialty.name}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Col>
                        </Row>
                        <div className="doctors-list" style={{ maxHeight: '250px', overflowY: 'auto' }}>
                            <Table striped bordered hover size="sm">
                                <thead>
                                    <tr>
                                        <th>Seleccionar</th>
                                        <th>Nombre</th>
                                        <th>Especialidades</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {doctors
                                        .filter(doctor => !editAssignedDoctors.some(d => d.id === doctor.id))
                                        .map(doctor => (
                                            <tr
                                                key={doctor.id}
                                                className={editDoctorsToAdd.includes(doctor.id) ? 'table-primary' : ''}
                                                onClick={() => toggleDoctorToAdd(doctor.id)}
                                                style={{ cursor: 'pointer' }}
                                            >
                                                <td>
                                                    <Form.Check
                                                        type="checkbox"
                                                        checked={editDoctorsToAdd.includes(doctor.id)}
                                                        onChange={() => {}}
                                                    />
                                                </td>
                                                <td>{doctor.name}</td>
                                                <td>{doctor.specialty || ''}</td>
                                            </tr>
                                        ))}
                                    {doctors.filter(doctor => !editAssignedDoctors.some(d => d.id === doctor.id)).length === 0 && (
                                        <tr>
                                            <td colSpan="3" className="text-center text-muted">
                                                No hay terapeutas disponibles para agregar
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </Table>
                        </div>

                        {editDoctorsToAdd.length > 0 && (
                            <div className="mt-2">
                                <small className="text-info">
                                    {editDoctorsToAdd.length} terapeuta{editDoctorsToAdd.length > 1 ? 's' : ''} seleccionado{editDoctorsToAdd.length > 1 ? 's' : ''} para agregar
                                </small>
                            </div>
                        )}

                        {editFormError && (
                            <Alert variant="danger" className="d-flex align-items-center mt-3">
                                <FaExclamationCircle className="me-2" />
                                <div style={{ whiteSpace: 'pre-line' }}>{editFormError}</div>
                            </Alert>
                        )}
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button
                        variant="secondary"
                        onClick={handleCloseEdit}
                        disabled={editSaving}
                    >
                        Cancelar
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleEditSave}
                        disabled={editSaving || (editFirstNameTouched && editFirstNameError) || (editLastNameTouched && editLastNameError) || (editPhoneTouched && editPhoneError)}
                    >
                        {editSaving ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                Guardando...
                            </>
                        ) : (
                            'Guardar Cambios'
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>

            <Modal show={showConfirmModal} onHide={() => setShowConfirmModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>Confirmar acción</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p>{confirmMessage}</p>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowConfirmModal(false)}>
                        Cancelar
                    </Button>
                    <Button variant="danger" onClick={async () => {
                        setShowConfirmModal(false);
                        await onConfirm();
                    }}>
                        Confirmar
                    </Button>
                </Modal.Footer>
            </Modal>
        </Container>
    );
};

export default Patients;