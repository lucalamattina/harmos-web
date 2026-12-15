import { useCallback, useState } from 'react';
import api from '../../api/api';

export const useSpecialties = ({ onError }) => {
    const [specialties, setSpecialties] = useState([]);

    const fetchSpecialties = useCallback(async () => {
        try {
            const response = await api.get('/api/specialties');
            setSpecialties(response.data);
        } catch (err) {
            onError('Error al cargar especialidades');
        }
    }, [onError]);

    return { specialties, fetchSpecialties };
};
