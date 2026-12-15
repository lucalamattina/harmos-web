import { useCallback, useEffect, useState } from 'react';
import api from '../../api/api';

export const useSpecialties = ({ enabled }) => {
    const [specialties, setSpecialties] = useState([]);
    const [error, setError] = useState('');

    const reload = useCallback(async () => {
        try {
            const response = await api.get('/api/specialties');
            setSpecialties(response.data);
            setError('');
        } catch (err) {
            setError('Error al cargar especialidades');
        }
    }, []);

    useEffect(() => {
        if (enabled) reload();
    }, [enabled, reload]);

    return { specialties, error, reload };
};
