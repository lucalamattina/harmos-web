import { useState, useEffect, useCallback } from 'react';
import api from '../../api/api';

export const useDoctorOptions = ({ open, refreshSpecialties }) => {
    const [doctors, setDoctors] = useState([]);
    const [doctorSearchTerm, setDoctorSearchTerm] = useState('');
    const [doctorSpecialty, setDoctorSpecialty] = useState('');

    const fetchDoctors = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            params.append('page', '0');
            params.append('size', '1000');

            if (doctorSearchTerm) {
                params.append('name', doctorSearchTerm);
            }
            if (doctorSpecialty) {
                params.append('specialties', doctorSpecialty);
            }

            const response = await api.get(`/api/users?${params.toString()}`);
            const allDoctors = response.data.content || response.data || [];
            setDoctors(allDoctors);
        } catch (err) {
            setDoctors([]);
        }
    }, [doctorSearchTerm, doctorSpecialty]);

    useEffect(() => {
        if (open) {
            refreshSpecialties();
            fetchDoctors();
        }
    }, [open, fetchDoctors, refreshSpecialties]);

    useEffect(() => {
        if (open) {
            fetchDoctors();
        }
    }, [fetchDoctors, open]);

    const resetSearch = () => {
        setDoctorSearchTerm('');
        setDoctorSpecialty('');
    };

    return {
        doctors,
        doctorSearchTerm,
        setDoctorSearchTerm,
        doctorSpecialty,
        setDoctorSpecialty,
        fetchDoctors,
        resetSearch,
    };
};
