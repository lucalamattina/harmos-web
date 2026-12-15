import { useState, useCallback } from 'react';
import api from '../../api/api';

export const usePatientLookups = () => {
    const [statuses, setStatuses] = useState([]);
    const [specialties, setSpecialties] = useState([]);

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

    const refreshSpecialties = useCallback(() => {
        api.get('/api/specialties')
            .then(res => setSpecialties(res.data))
            .catch(() => setSpecialties([]));
    }, []);

    const loadLookups = useCallback(() => {
        fetchStatuses();
        fetchSpecialties();
    }, [fetchStatuses, fetchSpecialties]);

    return { statuses, specialties, loadLookups, refreshSpecialties };
};
