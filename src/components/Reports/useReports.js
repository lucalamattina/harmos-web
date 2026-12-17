import { useState, useEffect } from 'react';
import api from '../../api/api';
import { doctorChip, mineChip, patientChip } from '../NameFilter/PersonFilters';
import { searchDoctors, searchOwnPatients, searchPatients, useNameSearch } from '../NameFilter/useNameSearch';
import { fallbackPage, usePagedRequest } from '../../hooks/usePagedRequest';

const PAGE_SIZE = 10;
const LOAD_ERROR = 'Error al cargar los informes';
const NO_FILTERS = { title: '', patient: null, specialtyId: '', doctor: null, onlyMine: false };
const EMPTY_LIST = { reports: [], totalPages: 0, totalElements: 0 };

const buildQuery = ({ page, filters: { title, patient, specialtyId, doctor, onlyMine } }, currentUserId, { sortBy, sortDirection }) => {
    const params = new URLSearchParams({ page, size: PAGE_SIZE, sortBy, sortDirection });
    if (patient) params.append('patientId', patient.id);
    if (specialtyId) params.append('specialtyId', specialtyId);
    if (onlyMine && currentUserId) {
        params.append('doctorId', currentUserId);
    } else if (doctor) {
        params.append('doctorId', doctor.id);
    }
    if (title.trim()) params.append('title', title.trim());
    return params.toString();
};

export const useReports = ({ isAdmin, currentUser }) => {
    const [list, setList] = useState(EMPTY_LIST);
    const [loading, setLoading] = useState(true);
    const [tableLoading, setTableLoading] = useState(false);
    const [error, setError] = useState(null);
    const [sort, setSort] = useState({ sortBy: 'date', sortDirection: 'desc' });
    const { filters, setFilters, request, changePage, reload } = usePagedRequest(NO_FILTERS);
    const patientSearch = useNameSearch(isAdmin ? searchPatients : searchOwnPatients);
    const doctorSearch = useNameSearch(searchDoctors);
    const currentUserId = currentUser?.id;

    useEffect(() => {
        let isCurrent = true;

        const fetchReports = async () => {
            setTableLoading(true);
            try {
                const { data } = await api.get(`/api/reports/all?${buildQuery(request, currentUserId, sort)}`);
                if (!isCurrent) return;
                const items = Array.isArray(data?.reports) ? data.reports : [];
                const fallback = fallbackPage({ page: request.page, items, totalPages: data?.totalPages });
                if (fallback !== null) {
                    changePage(fallback);
                    return;
                }
                setList({ reports: items, totalPages: data?.totalPages || 0, totalElements: data?.totalElements || 0 });
                setError((prev) => (prev === LOAD_ERROR ? null : prev));
            } catch (err) {
                if (!isCurrent) return;
                console.error('Error al cargar informes:', err);
                setError(LOAD_ERROR);
                setList(EMPTY_LIST);
            }
            setLoading(false);
            setTableLoading(false);
        };

        fetchReports();
        return () => { isCurrent = false; };
    }, [request, currentUserId, sort, changePage]);

    const setFilter = (name, value) => setFilters((prev) => ({ ...prev, [name]: value }));
    const changeOnlyMine = (value) => {
        doctorSearch.choose('');
        setFilters((prev) => ({ ...prev, onlyMine: value, doctor: null }));
    };
    const clearFilters = () => {
        patientSearch.choose('');
        doctorSearch.choose('');
        setFilters({ ...NO_FILTERS });
    };

    const showMineChip = filters.onlyMine && currentUserId != null;
    const chips = {
        patient: patientChip(filters.patient, () => setFilter('patient', null)),
        doctor: showMineChip
            ? mineChip(currentUser, 'informes', () => changeOnlyMine(false))
            : doctorChip(filters.doctor, () => setFilter('doctor', null), currentUser),
    };
    const activeChips = [chips.patient, chips.doctor].filter(Boolean);
    const activeFilterCount = [...activeChips, filters.title, filters.specialtyId].filter(Boolean).length;

    const changeSort = (change) => {
        setSort((prev) => ({ ...prev, ...change }));
        changePage(0);
    };

    return {
        ...list,
        loading,
        tableLoading,
        error,
        setError,
        filters,
        setFilter,
        patientSearch,
        doctorSearch,
        showMineChip,
        changeOnlyMine,
        chips,
        activeChips,
        activeFilterCount,
        clearFilters,
        ...sort,
        setSortBy: (sortBy) => changeSort({ sortBy }),
        setSortDirection: (sortDirection) => changeSort({ sortDirection }),
        currentPage: request.page,
        changePage,
        reload,
    };
};
