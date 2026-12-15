import React, { useState, useEffect, useContext, useMemo } from 'react';
import { Button, Container, Spinner, Alert } from "react-bootstrap";
import { FaPlus } from 'react-icons/fa';
import api from '../../api/api';
import { AuthContext } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useMobileDetection, useCardLayout } from '../../hooks/useMobileDetection';
import { usePeriodicSync } from '../../hooks/usePeriodicSync';
import { useReportFile } from '../../hooks/useReportFile';
import { parseApiError } from '../../utils/apiErrors';
import FileViewer from '../FileViewer/FileViewer';
import FilterCard from '../FilterCard/FilterCard';
import ReportDetailModal from './ReportDetailModal';
import ReportFilters from './ReportFilters';
import ReportFormModal from './ReportFormModal';
import ReportList from './ReportList';
import { useReportLookups } from './useReportLookups';
import { useReports } from './useReports';
import './Reports.css';

const Reports = () => {
    const { isAdmin, currentUser: user } = useContext(AuthContext);
    const isMobile = useMobileDetection();
    // Cards instead of a table on phones and portrait tablets (up to 991px).
    const showCards = useCardLayout();

    const { syncNow } = usePeriodicSync(() => {});
    const confirm = useConfirm();

    const { patients, specialties, doctors, loadLookups } = useReportLookups(isAdmin);
    const {
        reports,
        loading,
        tableLoading,
        error,
        setError,
        filters,
        setFilter,
        activeFilterCount,
        clearFilters,
        sortBy,
        sortDirection,
        setSortBy,
        setSortDirection,
        currentPage,
        setCurrentPage,
        totalPages,
        totalElements,
        fetchReports,
    } = useReports(loadLookups);
    const reportFile = useReportFile({
        onError: setError,
        missingUrlMessage: 'URL de descarga no disponible',
        fallbackFilename: 'reporte',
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
                <ReportFilters
                    filters={filters}
                    onChange={setFilter}
                    patients={patients}
                    specialties={specialties}
                    doctors={doctors}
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
                    onChange: setCurrentPage,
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
