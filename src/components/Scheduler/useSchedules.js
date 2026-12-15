import { useEffect, useRef, useState } from 'react';
import { startOfWeek } from 'date-fns';
import { getSchedules } from '../../api/api';
import { scheduleToEvent } from './scheduleEvents';
import { ERROR_TYPES, logError, withTimeout } from './schedulerErrors';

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
    const [isLoading, setIsLoading] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let isCurrent = true;
        const isOnline = isOnlineRef.current;

        const fetchSchedules = async () => {
            setIsLoading(true);
            try {
                const params = {};
                if (doctorId) params.doctorId = doctorId;
                if (patient) params.patientId = patient.id;

                if (!isOnline) {
                    throw new Error('Sin conexión a internet');
                }

                const schedules = await withTimeout(getSchedules(params), 15000, 'getSchedules');
                if (!isCurrent) return;

                if (!Array.isArray(schedules)) {
                    throw new Error('Respuesta inválida de horarios: no es un array');
                }

                const weekStart = startOfWeek(currentDay, { weekStartsOn: 1 });
                setEvents(schedules.map((schedule) => scheduleToEvent(schedule, weekStart)).filter(Boolean));
                setError(null);
            } catch (err) {
                if (!isCurrent) return;
                logError(ERROR_TYPES.API, 'fetchSchedules', err, {
                    params: { doctorId, patientId: patient?.id },
                    networkStatus: isOnline
                });
                setError(err.message.includes('Timeout')
                    ? 'La carga de horarios está tardando demasiado. Revisá tu conexión.'
                    : 'Error al cargar los horarios.');
            }
            setIsLoading(false);
        };

        fetchSchedules();
        return () => { isCurrent = false; };
    }, [doctorId, patient, currentDay, attempt, isOnlineRef]);

    const retry = () => setAttempt((prev) => prev + 1);
    const addEvent = (event) => setEvents((prev) => [...prev, event]);
    const removeEvent = (id) => setEvents((prev) => prev.filter((event) => event.id !== id));

    return { events, addEvent, removeEvent, error, isLoading, retry };
};
