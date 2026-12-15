import { useState, useEffect } from 'react';
import api from '../../api/api';

export const usePatientLookups = () => {
    const [statuses, setStatuses] = useState([]);
    const [specialties, setSpecialties] = useState([]);

    useEffect(() => {
        const load = async (url, setOptions) => {
            try {
                const { data } = await api.get(url);
                setOptions(Array.isArray(data) ? data : []);
            } catch (err) {
                setOptions([]);
            }
        };
        load('/api/patients/statuses', setStatuses);
        load('/api/specialties', setSpecialties);
    }, []);

    return { statuses, specialties };
};
