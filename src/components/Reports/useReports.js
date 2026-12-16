import { useState, useEffect } from 'react';
import api from '../../api/api';
import { fallbackPage, usePagedRequest } from '../../hooks/usePagedRequest';

const PAGE_SIZE = 10;
const NO_FILTERS = { title: '', patientId: '', specialtyId: '', doctorId: '' };
const EMPTY_LIST = { reports: [], totalPages: 0, totalElements: 0 };

const buildQuery = ({ page, filters: { title, patientId, specialtyId, doctorId } }, { sortBy, sortDirection }) => {
    const params = new URLSearchParams({ page, size: PAGE_SIZE, sortBy, sortDirection });
    if (patientId) params.append('patientId', patientId);
    if (specialtyId) params.append('specialtyId', specialtyId);
    if (doctorId) params.append('doctorId', doctorId);
    if (title.trim()) params.append('title', title.trim());
    return params.toString();
};

export const useReports = () => {
    const [list, setList] = useState(EMPTY_LIST);
    const [loading, setLoading] = useState(true);
    const [tableLoading, setTableLoading] = useState(false);
    const [error, setError] = useState(null);
    const [sort, setSort] = useState({ sortBy: 'date', sortDirection: 'desc' });
    const { filters, setFilters, request, changePage, reload } = usePagedRequest(NO_FILTERS);

    useEffect(() => {
        let isCurrent = true;

        const fetchReports = async () => {
            setTableLoading(true);
            try {
                const { data } = await api.get(`/api/reports/all?${buildQuery(request, sort)}`);
                if (!isCurrent) return;
                const items = Array.isArray(data?.reports) ? data.reports : [];
                const fallback = fallbackPage({ page: request.page, items, totalPages: data?.totalPages });
                if (fallback !== null) {
                    changePage(fallback);
                    return;
                }
                setList({ reports: items, totalPages: data?.totalPages || 0, totalElements: data?.totalElements || 0 });
            } catch (err) {
                if (!isCurrent) return;
                console.error('Error al cargar informes:', err);
                setError('Error al cargar los informes');
                setList(EMPTY_LIST);
            }
            setLoading(false);
            setTableLoading(false);
        };

        fetchReports();
        return () => { isCurrent = false; };
    }, [request, sort, changePage]);

    const setFilter = (name, value) => setFilters((prev) => ({ ...prev, [name]: value }));
    const clearFilters = () => setFilters({ ...NO_FILTERS });
    const activeFilterCount = Object.values(filters).filter(Boolean).length;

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
