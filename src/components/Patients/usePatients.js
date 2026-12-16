import { useState, useEffect } from 'react';
import api from '../../api/api';
import { patientSort } from '../../api/patients';
import { doctorChip as buildDoctorChip } from '../NameFilter/PersonFilters';
import { searchDoctors, useNameSearch } from '../NameFilter/useNameSearch';
import { fallbackPage, usePagedRequest } from '../../hooks/usePagedRequest';

const PAGE_SIZE = 10;
const NO_FILTERS = { name: '', doctor: null, status: '', specialty: '', onlyMine: false };

const buildQuery = ({ page, filters: { name, doctor, status, specialty, onlyMine } }, currentUserId, sortDirection) => {
    const params = new URLSearchParams([['page', page], ['size', PAGE_SIZE], ...patientSort(sortDirection)]);
    if (name) params.append('name', name);
    if (onlyMine && currentUserId) {
        params.append('doctorId', currentUserId);
    } else if (doctor) {
        params.append('doctorId', doctor.id);
    }
    if (status) params.append('status', status);
    if (specialty) params.append('specialty', specialty);
    return params.toString();
};

export const usePatients = ({ isAdmin, currentUser }) => {
    const [patients, setPatients] = useState([]);
    const [totalPages, setTotalPages] = useState(0);
    const [loading, setLoading] = useState(true);
    const [fetching, setFetching] = useState(true);
    const [error, setError] = useState(null);
    const [sortDirection, setSortDirection] = useState('asc');
    // Admins have no patients or schedules of their own, so they start seeing everyone.
    const { filters, setFilters, request, changePage, reload } = usePagedRequest({ ...NO_FILTERS, onlyMine: !isAdmin });
    const doctorSearch = useNameSearch(searchDoctors);
    const currentUserId = currentUser?.id;

    useEffect(() => {
        let isCurrent = true;

        const fetchPatients = async () => {
            setFetching(true);
            try {
                const { data } = await api.get(`/api/patients?${buildQuery(request, currentUserId, sortDirection)}`);
                if (!isCurrent) return;
                const items = data.content || [];
                const fallback = fallbackPage({ page: request.page, items, totalPages: data.totalPages });
                if (fallback !== null) {
                    changePage(fallback);
                    return;
                }
                setPatients(items);
                setTotalPages(data.totalPages);
                setError(null);
            } catch (err) {
                if (!isCurrent) return;
                setError('Error al cargar los pacientes');
            }
            setLoading(false);
            setFetching(false);
        };

        fetchPatients();
        return () => { isCurrent = false; };
    }, [request, currentUserId, sortDirection, changePage]);

    const setFilter = (name, value) => setFilters((prev) => ({ ...prev, [name]: value }));
    const changeOnlyMine = (value) => {
        doctorSearch.choose('');
        setFilters((prev) => ({ ...prev, onlyMine: value, doctor: null }));
    };
    const clearFilters = () => {
        doctorSearch.choose('');
        setFilters({ ...NO_FILTERS });
    };
    const changeSortDirection = (direction) => {
        setSortDirection(direction);
        changePage(0);
    };

    const showMineChip = filters.onlyMine && currentUserId != null;
    const doctorChip = showMineChip ? {
        label: `${currentUser.name || 'Mis pacientes'} (vos)`,
        removeLabel: 'Quitar filtro de mis pacientes',
        onRemove: () => changeOnlyMine(false),
    } : buildDoctorChip(filters.doctor, () => setFilter('doctor', null));
    const activeFilterCount = [doctorChip, filters.name, filters.specialty, filters.status]
        .filter(Boolean).length;

    return {
        patients,
        loading,
        fetching,
        error,
        filters,
        setFilter,
        doctorSearch,
        doctorChip,
        showMineChip,
        changeOnlyMine,
        activeFilterCount,
        clearFilters,
        sortDirection,
        changeSortDirection,
        currentPage: request.page,
        changePage,
        totalPages,
        reload,
    };
};
