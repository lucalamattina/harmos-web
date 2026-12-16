import { useRef, useState } from 'react';
import api from '../../api/api';
import { isForbiddenError } from '../../utils/apiErrors';

export const usePatientReports = () => {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    // 403 when fetching reports: the therapist is not assigned to this patient.
    const [forbidden, setForbidden] = useState(false);

    const latestLoad = useRef(0);

    const load = async (patientId) => {
        const thisLoad = ++latestLoad.current;
        const isCurrent = () => thisLoad === latestLoad.current;
        setReports([]);
        setLoading(true);
        setError(null);
        setForbidden(false);
        try {
            const params = new URLSearchParams();
            params.append('page', '0');
            params.append('size', '100');
            params.append('sortBy', 'date');
            params.append('sortDirection', 'desc');
            params.append('patientId', patientId);

            const response = await api.get(`/api/reports/all?${params.toString()}`);
            if (!isCurrent()) return;
            const data = response.data;
            if (data && Array.isArray(data.reports)) {
                setReports(data.reports);
            } else if (Array.isArray(data)) {
                setReports(data);
            } else {
                setReports([]);
            }
        } catch (err) {
            if (!isCurrent()) return;
            if (isForbiddenError(err)) {
                setForbidden(true);
                return;
            }
            console.error('Error al cargar informes del paciente:', err);
            setError('Error al cargar los informes del paciente');
        } finally {
            if (isCurrent()) setLoading(false);
        }
    };

    const reset = () => {
        latestLoad.current += 1;
        setReports([]);
        setLoading(false);
        setError(null);
        setForbidden(false);
    };

    return { reports, loading, error, forbidden, load, reset };
};
