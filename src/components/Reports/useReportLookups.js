import { useEffect, useState } from 'react';
import api from '../../api/api';
import { PATIENT_SORT } from '../../api/patients';
import { getTokenUserId } from '../../utils/auth';

const toList = (data) => {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.content)) return data.content;
    if (data && Array.isArray(data.data)) return data.data;
    return [];
};

export const useReportLookups = (isAdmin) => {
    const [patients, setPatients] = useState([]);
    const [specialties, setSpecialties] = useState([]);
    const [doctors, setDoctors] = useState([]);

    useEffect(() => {
        const fetchPatients = async () => {
            try {
                // Admins see every patient; therapists only their own, so doctorId is sent explicitly.
                const params = new URLSearchParams([['page', '0'], ['size', '1000'], ...PATIENT_SORT]);
                if (!isAdmin) {
                    const userId = getTokenUserId();
                    if (!userId) {
                        setPatients([]);
                        return;
                    }
                    params.append('doctorId', userId);
                }
                const response = await api.get(`/api/patients?${params.toString()}`);
                setPatients(toList(response.data));
            } catch (err) {
                console.error('Error al cargar pacientes:', err);
                setPatients([]);
            }
        };

        const fetchSpecialties = async () => {
            try {
                const response = await api.get('/api/specialties');
                setSpecialties(toList(response.data));
            } catch (err) {
                console.error('Error al cargar especialidades:', err);
                setSpecialties([]);
            }
        };

        const fetchDoctors = async () => {
            try {
                const response = await api.get('/api/users?page=0&size=1000');
                setDoctors(toList(response.data));
            } catch (err) {
                console.error('Error al cargar doctores:', err);
                setDoctors([]);
            }
        };

        fetchPatients();
        fetchSpecialties();
        fetchDoctors();
    }, [isAdmin]);

    return { patients, specialties, doctors };
};
