import { useEffect, useRef, useState } from 'react';
import { addDays, format, startOfWeek } from 'date-fns';
import { getSchedules } from '../../api/api';
import { scheduleToEvent } from './scheduleEvents';
import { ERROR_TYPES, logError, withTimeout } from './schedulerErrors';

const NO_ERROR = {
    hasError: false,
    type: null,
    message: '',
    lastOperation: '',
    timestamp: null,
    retryCount: 0,
    canRetry: false
};

const useOnlineRef = () => {
    const isOnlineRef = useRef(navigator.onLine);

    useEffect(() => {
        const handleOnline = () => {
            isOnlineRef.current = true;
            console.log('🌐 Conexión restaurada');
        };
        const handleOffline = () => {
            isOnlineRef.current = false;
            logError(ERROR_TYPES.NETWORK, 'Connection Lost', new Error('Usuario offline'));
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    return isOnlineRef;
};

export const useSchedules = ({ doctorId, patient, currentDay }) => {
    const isOnlineRef = useOnlineRef();
    const [events, setEvents] = useState([]);
    const [error, setError] = useState(null);
    const [errorDetails, setErrorDetails] = useState(NO_ERROR);
    const retryCountRef = useRef(0);
    retryCountRef.current = errorDetails.retryCount;

    const clearError = () => setErrorDetails(NO_ERROR);

    const retry = () => {
        if (errorDetails.canRetry && errorDetails.retryCount < 3) {
            console.log(`🔄 Reintentando operación: ${errorDetails.lastOperation}`);
            clearError();
            window.location.reload();
        }
    };

    useEffect(() => {
        const isOnline = isOnlineRef.current;
        // Read when the request starts: overlapping requests that fail count as one attempt.
        const retryCount = retryCountRef.current;

        const fetchSchedules = async () => {
            const startTime = performance.now();
            setError(null);

            try {
                console.log('📅 Iniciando carga de horarios...');

                const params = {};
                if (doctorId) params.doctorId = doctorId;
                if (patient) params.patientId = patient.id;

                console.log('📅 Parámetros de búsqueda:', params);

                if (!isOnline) {
                    throw new Error('Sin conexión a internet');
                }

                const schedules = await withTimeout(getSchedules(params), 15000, 'getSchedules');
                console.log(`📅 Horarios obtenidos: ${schedules?.length || 0} items`);

                if (!schedules || !Array.isArray(schedules)) {
                    throw new Error('Respuesta inválida de horarios: no es un array');
                }

                const weekStart = startOfWeek(currentDay, { weekStartsOn: 1 });

                console.log('🔄 Procesando eventos del calendario...');
                console.log('📅 Semana objetivo:', format(weekStart, 'dd/MM/yyyy'), '-', format(addDays(weekStart, 6), 'dd/MM/yyyy'));
                console.log('🎯 CurrentDay:', format(currentDay, 'dd/MM/yyyy'));

                setEvents(schedules.map((schedule) => scheduleToEvent(schedule, weekStart)).filter(Boolean));

                console.log(`✅ Horarios cargados exitosamente en ${(performance.now() - startTime).toFixed(2)}ms`);
                setErrorDetails(NO_ERROR);
            } catch (err) {
                logError(ERROR_TYPES.API, 'fetchSchedules', err, {
                    params: { doctorIdFilter: doctorId, selectedPatientFilter: patient },
                    networkStatus: isOnline
                });

                const isTimeout = err.message.includes('Timeout');
                setErrorDetails({
                    hasError: true,
                    type: isTimeout ? ERROR_TYPES.TIMEOUT : ERROR_TYPES.API,
                    message: isTimeout
                        ? 'La carga de horarios está tardando demasiado. Revisá tu conexión.'
                        : 'Error al cargar los horarios.',
                    lastOperation: 'fetchSchedules',
                    timestamp: new Date(),
                    retryCount: retryCount + 1,
                    canRetry: retryCount < 2
                });
                setError('Error al cargar los horarios.');
            }
        };

        fetchSchedules();
    }, [doctorId, patient, currentDay, isOnlineRef]);

    const addEvent = (event) => setEvents((prev) => [...prev, event]);
    const removeEvent = (id) => setEvents((prev) => prev.filter((event) => event.id !== id));

    return { events, addEvent, removeEvent, error, errorDetails, clearError, retry };
};
