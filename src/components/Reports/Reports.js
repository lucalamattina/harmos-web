import React, { useState, useEffect, useContext, useMemo } from 'react';
import { Button, Container, Alert } from "react-bootstrap";
import { FaPlus } from 'react-icons/fa';
import api from '../../api/api';
import { AuthContext } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useMobileDetection, useCardLayout } from '../../hooks/useMobileDetection';
import { useReportFile } from '../../hooks/useReportFile';
import { parseApiError } from '../../utils/apiErrors';
import FileViewer from '../FileViewer/FileViewer';
import FilterCard from '../FilterCard/FilterCard';
import { FilterChipList } from '../NameFilter/FilterChip';
import ReportDetailModal from './ReportDetailModal';
import ReportFilters from './ReportFilters';
import ReportFormModal from './ReportFormModal';
import ReportList from './ReportList';
import { useReportLookups } from './useReportLookups';
import { useReports } from './useReports';
import './Reports.css';
import PageLoader from '../PageLoader/PageLoader';

const Reports = () => {
    const { isAdmin, currentUser: user } = useContext(AuthContext);
    const isMobile = useMobileDetection();
    // Cards instead of a table on phones and portrait tablets (up to 991px).
    const showCards = useCardLayout();

    const confirm = useConfirm();

    const { patients, specialties } = useReportLookups(isAdmin);
    const {
        reports,
        loading,
        tableLoading,
        error,
        setError,
        filters,
        setFilter,
        patientSearch,
        doctorSearch,
        showMineChip,
        changeOnlyMine,
        chips,
        activeChips,
        activeFilterCount,
        clearFilters,
        sortBy,
        sortDirection,
        setSortBy,
        setSortDirection,
        currentPage,
        changePage,
        totalPages,
        totalElements,
        reload,
    } = useReports({ isAdmin, currentUser: user });
    const reportFile = useReportFile({
        onError: setError,
        missingUrlMessage: 'URL de descarga no disponible',
        fallbackFilename: 'informe',
    });

    const [showForm, setShowForm] = useState(false);
    const [formReport, setFormReport] = useState(null);
    const [showViewModal, setShowViewModal] = useState(false);
    const [selectedReport, setSelectedReport] = useState(null);
    const [filtersExpanded, setFiltersExpanded] = useState(!isMobile);

    useEffect(() => {
        setFiltersExpanded(!isMobile);
    }, [isMobile]);

    const ownSpecialty = useMemo(
        () => specialties.find(specialty => specialty.name === user?.specialty) || null,
        [specialties, user]
    );
    const canCreateReport = isAdmin || Boolean(ownSpecialty);
    const missingSpecialty = !isAdmin && !user?.specialty;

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
            reload();
        } else {
            changePage(0);
        }
        setError(null);
    };

    const handleFormReportGone = () => {
        setError('El informe ya no existe.');
        reload();
    };

    const openViewModal = async (reportId) => {
        try {
            const response = await api.get(`/api/reports/${reportId}`);
            setSelectedReport(response.data);
            setShowViewModal(true);
        } catch (error) {
            console.error('Error al cargar informe:', error);
            setError('Error al cargar el informe');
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
                    reload();
                    setError(null);
                } catch (error) {
                    console.error('Error al eliminar informe:', error);
                    const { message, status } = parseApiError(error, 'Error al eliminar el informe');
                    if (status === 403) {
                        setError('No tenés permiso para realizar esta acción');
                    } else if (status === 404) {
                        setError('El informe ya no existe.');
                        reload();
                    } else {
                        setError(message);
                    }
                }
            },
        });
    };

    const canModify = (report) => isAdmin || (
        Boolean(report.doctor?.id) && Boolean(user?.id) && Number(report.doctor.id) === Number(user.id)
    );

    const actions = {
        onView: openViewModal,
        onPreview: reportFile.preview,
        onDownload: reportFile.download,
        onEdit: openEditModal,
        onDelete: openDeleteModal,
        canModify,
    };

    if (loading) {
        return <PageLoader />;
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
                summary={activeChips.length > 0 && <FilterChipList chips={activeChips} />}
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
                <ReportFilters
                    filters={filters}
                    onChange={setFilter}
                    specialties={specialties}
                    patientSearch={patientSearch}
                    doctorSearch={doctorSearch}
                    chips={chips}
                    onShowMine={user?.id != null && !showMineChip ? () => changeOnlyMine(true) : undefined}
                />
            </FilterCard>

            <ReportList
                reports={reports}
                showCards={showCards}
                loading={tableLoading}
                sort={{
                    sortBy,
                    sortDirection,
                    onSortByChange: setSortBy,
                    onSortDirectionChange: setSortDirection,
                }}
                pagination={{
                    page: currentPage,
                    totalPages,
                    totalElements,
                    onChange: changePage,
                }}
                actions={actions}
            />

            <ReportDetailModal
                show={showViewModal}
                report={selectedReport}
                onHide={() => setShowViewModal(false)}
                onPreview={reportFile.preview}
                onDownload={reportFile.download}
            />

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

            <FileViewer {...reportFile.viewerProps} />
        </Container>
    );
};

export default Reports;
