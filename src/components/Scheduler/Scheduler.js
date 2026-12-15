import './Scheduler.css';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import React, { useCallback, useContext, useEffect, useState } from 'react';
import { startOfWeek } from 'date-fns';
import { Alert, Card, Container } from 'react-bootstrap';
import { deleteSchedule } from '../../api/api';
import { AuthContext } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useMobileDetection } from '../../hooks/useMobileDetection';
import { apiErrorMessage } from '../../utils/apiErrors';
import FilterCard from '../FilterCard/FilterCard';
import { MineChip } from '../MineFilter/MineFilter';
import CardLabelSwitch from './CardLabelSwitch';
import NewScheduleModal from './NewScheduleModal';
import ScheduleCalendar from './ScheduleCalendar';
import ScheduleDetailModal from './ScheduleDetailModal';
import ScheduleFilters from './ScheduleFilters';
import SchedulerErrorScreen from './SchedulerErrorScreen';
import { useCardLabel } from './useCardLabel';
import { useNewSchedule } from './useNewSchedule';
import { useScheduleFilters } from './useScheduleFilters';
import { useSchedules } from './useSchedules';

const currentMonday = () => startOfWeek(new Date(), { weekStartsOn: 1 });

const Scheduler = () => {
    const { isAdmin, currentUser } = useContext(AuthContext);
    const isMobile = useMobileDetection();
    const confirm = useConfirm();

    // Avoids rendering the calendar before the first mobile detection.
    const [isInitialized, setIsInitialized] = useState(false);
    const [filtersExpanded, setFiltersExpanded] = useState(!isMobile);
    const [currentDay, setCurrentDay] = useState(currentMonday);
    const [showDetails, setShowDetails] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState(null);

    useEffect(() => {
        const timer = setTimeout(() => setIsInitialized(true), 150);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        if (isInitialized) setCurrentDay(currentMonday());
    }, [isInitialized]);

    useEffect(() => {
        if (isInitialized) setFiltersExpanded(!isMobile);
    }, [isMobile, isInitialized]);

    const filters = useScheduleFilters({ isAdmin, currentUser });
    const { showMineChip } = filters;
    const { events, addEvent, removeEvent, error, errorDetails, clearError, retry } = useSchedules({
        doctorId: filters.doctorId,
        patient: filters.selectedPatient,
        currentDay,
    });
    const newSchedule = useNewSchedule({ onCreated: addEvent });
    const [cardLabel, changeCardLabel] = useCardLabel(showMineChip ? 'patient' : 'doctor');

    const mineChipProps = {
        label: `${currentUser?.name || 'Mis horarios'} (vos)`,
        removeLabel: 'Quitar filtro de mis horarios',
        onRemove: () => filters.changeOnlyMine(false),
    };

    const handleSelectSlot = (slot) => {
        if (isAdmin) newSchedule.open(slot);
    };

    const handleSelectEvent = useCallback((event) => {
        setSelectedEvent(event);
        setShowDetails(true);
    }, []);

    const handleDelete = () => {
        const schedule = selectedEvent;
        setShowDetails(false);
        confirm({
            title: 'Eliminar horario',
            message: (
                <>
                    <p>¿Seguro que querés eliminar este horario?</p>
                    <p className="mb-0"><strong>{schedule.doctorName} con {schedule.patientName}</strong></p>
                </>
            ),
            onConfirm: async () => {
                try {
                    await deleteSchedule(schedule.id);
                } catch (err) {
                    console.error("Error deleting schedule:", err);
                    throw new Error(apiErrorMessage(err, 'No se pudo eliminar el horario.'));
                }
                removeEvent(schedule.id);
            },
        });
    };

    if (errorDetails.hasError) {
        return <SchedulerErrorScreen details={errorDetails} onRetry={retry} onClose={clearError} />;
    }

    if (error) return (
        <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '200px' }}>
            <Alert variant="danger" className="text-center">{error}</Alert>
        </Container>
    );

    if (!isInitialized) {
        return (
            <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '200px' }}>
                <div className="text-center">
                    <div className="spinner-border text-primary" role="status">
                        <span className="visually-hidden">Cargando...</span>
                    </div>
                    <p className="mt-2 mb-0">Inicializando vista...</p>
                </div>
            </Container>
        );
    }

    return (
        <Container className="scheduler-container">
            {isAdmin && (
                <Alert variant="info" className="mb-3">
                    <strong>Vista de administrador:</strong> Como administrador, podés ver todos los horarios, crear nuevos y eliminarlos.
                </Alert>
            )}

            <FilterCard
                expanded={filtersExpanded}
                onToggle={() => setFiltersExpanded(!filtersExpanded)}
                activeCount={filters.activeCount}
                onClear={filters.clear}
                summary={showMineChip && <MineChip {...mineChipProps} />}
            >
                <ScheduleFilters
                    filters={filters}
                    canFilterMine={currentUser?.id != null}
                    mineChipProps={mineChipProps}
                />
            </FilterCard>

            <Card>
                <Card.Header>
                    <div className="d-flex justify-content-between align-items-center">
                        <span className="scheduler-card-title">Agenda por días</span>
                        <CardLabelSwitch value={cardLabel} onChange={changeCardLabel} />
                    </div>
                </Card.Header>
                <Card.Body>
                    <ScheduleCalendar
                        events={events}
                        date={currentDay}
                        cardLabel={cardLabel}
                        isMobile={isMobile}
                        selectable={isAdmin}
                        onSelectEvent={handleSelectEvent}
                        onSelectSlot={handleSelectSlot}
                    />
                </Card.Body>
            </Card>

            <ScheduleDetailModal
                show={showDetails}
                event={selectedEvent}
                isAdmin={isAdmin}
                onHide={() => setShowDetails(false)}
                onDelete={handleDelete}
            />

            <NewScheduleModal form={newSchedule} />
        </Container>
    );
};

export default Scheduler;
