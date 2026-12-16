import React, { useState, useEffect, useContext, useRef } from 'react';
import { Button, Container, Card, Alert, Form } from "react-bootstrap";
import { FaExclamationCircle, FaPlus } from 'react-icons/fa';
import api from '../../api/api';
import { isForbiddenError, PERMISSION_DENIED_MESSAGE } from '../../utils/apiErrors';
import { AuthContext } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useMobileDetection, useCardLayout } from '../../hooks/useMobileDetection';
import { useReportFile } from '../../hooks/useReportFile';
import FileViewer from '../FileViewer/FileViewer';
import { MineChip } from '../MineFilter/MineFilter';
import FilterCard from '../FilterCard/FilterCard';
import LoadError from '../LoadError/LoadError';
import Pagination from '../Pagination/Pagination';
import AddDoctorsModal from './AddDoctorsModal';
import PatientCards from './PatientCards';
import PatientDetailModal from './PatientDetailModal';
import PatientFilters from './PatientFilters';
import PatientFormModal from './PatientFormModal';
import PatientTable from './PatientTable';
import { useDoctorOptions } from './useDoctorOptions';
import { usePatientLookups } from './usePatientLookups';
import { usePatientReports } from './usePatientReports';
import { usePatients } from './usePatients';
import './Patients.css';
import PageLoader from '../PageLoader/PageLoader';

const Patients = () => {
    const { isAdmin, currentUser } = useContext(AuthContext);
    const isMobile = useMobileDetection();
    // Cards instead of a table on phones and portrait tablets (up to 991px).
    const showCards = useCardLayout();
    const confirm = useConfirm();

    const { statuses, specialties, reload: reloadLookups } = usePatientLookups();
    const {
        patients,
        loading,
        fetching,
        error,
        filters,
        setFilter,
        showMineChip,
        changeOnlyMine,
        activeFilterCount,
        clearFilters,
        sortDirection,
        changeSortDirection,
        currentPage,
        changePage,
        totalPages,
        reload,
    } = usePatients({ isAdmin, currentUser });

    // Error from a single action (e.g. 403 on delete), shown as a dismissible
    // banner without replacing the list.
    const [actionError, setActionError] = useState(null);
    const [downloadError, setDownloadError] = useState(null);
    const [addDoctorError, setAddDoctorError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [formPatient, setFormPatient] = useState(null);
    const [showDetails, setShowDetails] = useState(false);
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [showAddDoctor, setShowAddDoctor] = useState(false);
    const [selectedDoctors, setSelectedDoctors] = useState([]);
    const [filtersExpanded, setFiltersExpanded] = useState(!isMobile);

    const latestOpening = useRef(0);

    const doctorOptions = useDoctorOptions({ open: showForm || showAddDoctor });
    const patientReports = usePatientReports();
    const reportFile = useReportFile({
        onError: setDownloadError,
        missingUrlMessage: 'No se encontró archivo para descargar',
        fallbackFilename: 'informe',
    });

    const downloadReport = (report) => {
        setDownloadError(null);
        return reportFile.download(report);
    };

    useEffect(() => {
        setFiltersExpanded(!isMobile);
    }, [isMobile]);

    const mineChipProps = {
        label: `${currentUser?.name || 'Mis pacientes'} (vos)`,
        removeLabel: 'Quitar filtro de mis pacientes',
        onRemove: () => changeOnlyMine(false),
    };

    const startOpening = () => {
        const opening = ++latestOpening.current;
        return () => opening === latestOpening.current;
    };

    const retryLoad = () => {
        reload();
        if (statuses.length === 0 || specialties.length === 0) reloadLookups();
    };

    const fetchPatientDetails = async (patientId) => {
        const isLatest = startOpening();
        try {
            const response = await api.get(`/api/patients/${patientId}`);
            if (!isLatest()) return;
            setSelectedPatient(response.data);
            setDownloadError(null);
            setShowDetails(true);
            patientReports.load(patientId);
        } catch (err) {
            if (isLatest()) setActionError('Error al cargar los detalles del paciente');
        }
    };

    const handleCloseDetails = () => {
        setShowDetails(false);
        setSelectedPatient(null);
        patientReports.reset();
    };

    const handleOpenAddDoctor = () => {
        setAddDoctorError('');
        setShowAddDoctor(true);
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
                reload();

                const { data: updatedPatient } = await api.get(`/api/patients/${selectedPatient.id}`);
                setSelectedPatient((shown) => (shown?.id === selectedPatient.id ? updatedPatient : shown));

                setShowAddDoctor(false);
                setSelectedDoctors([]);
            } catch (err) {
                if (isForbiddenError(err)) {
                    setAddDoctorError(PERMISSION_DENIED_MESSAGE);
                    return;
                }
                setAddDoctorError('Error al agregar terapeutas al paciente');
            }
        }
    };

    const handleCloseAddDoctor = () => {
        setShowAddDoctor(false);
        setAddDoctorError('');
        setSelectedDoctors([]);
        doctorOptions.resetSearch();
    };

    const handleDeletePatient = (patient) => {
        if (!isAdmin) {
            setActionError(PERMISSION_DENIED_MESSAGE);
            return;
        }

        confirm({
            title: 'Eliminar paciente',
            message: `¿Seguro que querés eliminar a ${patient.firstName} ${patient.lastName}?`,
            warning: 'También se eliminan sus horarios y sus informes. Esta acción no se puede deshacer.',
            onConfirm: async () => {
                try {
                    await api.delete(`/api/patients/${patient.id}`);
                    setActionError(null);
                    reload();
                } catch (err) {
                    if (isForbiddenError(err)) {
                        setActionError(PERMISSION_DENIED_MESSAGE);
                        return;
                    }
                    setActionError('Error al eliminar el paciente');
                }
            },
        });
    };

    const handleOpenNew = () => {
        startOpening();
        setFormPatient(null);
        setShowForm(true);
    };

    const handleOpenEdit = async (patient) => {
        if (!isAdmin) {
            setActionError(PERMISSION_DENIED_MESSAGE);
            return;
        }
        const isLatest = startOpening();
        try {
            const response = await api.get(`/api/patients/${patient.id}`);
            if (!isLatest()) return;
            setFormPatient(response.data);
            setShowForm(true);
        } catch (err) {
            if (isLatest()) setActionError('Error al cargar los datos del paciente para editar');
        }
    };

    const handleCloseForm = () => {
        setShowForm(false);
        doctorOptions.resetSearch();
    };

    const actions = {
        onView: fetchPatientDetails,
        onEdit: handleOpenEdit,
        onDelete: handleDeletePatient,
    };

    if (loading) return <PageLoader />;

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
                onClear={clearFilters}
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
                <PatientFilters
                    filters={filters}
                    onChange={setFilter}
                    showMineChip={showMineChip}
                    canFilterMine={currentUser?.id != null}
                    onShowMine={() => changeOnlyMine(true)}
                    mineChipProps={mineChipProps}
                    specialties={specialties}
                    statuses={statuses}
                />
            </FilterCard>

            <Card className="patients-table-container">
                <Card.Header className="d-flex justify-content-between align-items-center gap-2">
                    <span>Pacientes</span>
                    <Form.Select
                        size="sm"
                        className="w-auto"
                        aria-label="Ordenar pacientes"
                        value={sortDirection}
                        onChange={(e) => changeSortDirection(e.target.value)}
                    >
                        <option value="asc">Apellido A-Z</option>
                        <option value="desc">Apellido Z-A</option>
                    </Form.Select>
                </Card.Header>
                <Card.Body style={{position: 'relative', minHeight: '200px'}}>
                    {error && <LoadError message={error} isLoading={fetching} onRetry={retryLoad} />}
                    {!error && showCards && <PatientCards patients={patients} isAdmin={isAdmin} actions={actions} />}
                    {!error && !showCards && <PatientTable patients={patients} isAdmin={isAdmin} actions={actions} />}
                </Card.Body>
            </Card>

            {!error && <Pagination page={currentPage} totalPages={totalPages} onChange={changePage} />}

            <PatientDetailModal
                show={showDetails}
                patient={selectedPatient}
                isAdmin={isAdmin}
                reports={patientReports}
                showCards={showCards}
                onHide={handleCloseDetails}
                onAddDoctors={handleOpenAddDoctor}
                onPreviewReport={reportFile.preview}
                onDownloadReport={downloadReport}
                downloadError={downloadError}
            />

            <FileViewer {...reportFile.viewerProps} />

            <AddDoctorsModal
                show={isAdmin && showAddDoctor}
                onHide={handleCloseAddDoctor}
                onSubmit={handleAddDoctors}
                error={addDoctorError}
                selectedIds={selectedDoctors}
                onToggle={id => setSelectedDoctors(prev =>
                    prev.includes(id) ? prev.filter(d => d !== id) : [...prev, id]
                )}
                excludeIds={selectedPatient?.doctors?.map(d => d.id) || []}
                doctorOptions={doctorOptions}
                specialties={specialties}
            />

            <PatientFormModal
                show={isAdmin && showForm}
                patient={formPatient}
                statuses={statuses}
                doctors={doctorOptions.doctors}
                specialties={specialties}
                doctorSearchTerm={doctorOptions.doctorSearchTerm}
                onDoctorSearchChange={doctorOptions.setDoctorSearchTerm}
                doctorSpecialty={doctorOptions.doctorSpecialty}
                onDoctorSpecialtyChange={doctorOptions.setDoctorSpecialty}
                onSaved={reload}
                onHide={handleCloseForm}
            />
        </Container>
    );
};

export default Patients;
