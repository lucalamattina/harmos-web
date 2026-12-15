import { useEffect, useState } from 'react';
import api from '../../api/api';
import { useDebounce } from '../../hooks/useDebounce';

const NO_FILTERS = { name: '', email: '', specialty: '' };
const PAGE_SIZE = 10;

const buildQuery = ({ page, filters: { name, email, specialty } }) => {
    const params = new URLSearchParams();
    if (email) params.append('email', email);
    if (name) params.append('name', name);
    if (specialty) params.append('specialties', specialty);
    params.append('page', page);
    params.append('size', PAGE_SIZE);
    return params.toString();
};

export const useAdminUsers = ({ enabled }) => {
    const [users, setUsers] = useState([]);
    const [pagination, setPagination] = useState({ currentPage: 0, totalPages: 0 });
    const [error, setError] = useState('');
    const [filters, setFilters] = useState(NO_FILTERS);
    const [request, setRequest] = useState({ page: 0, filters: NO_FILTERS });
    const debouncedFilters = useDebounce(filters, 300);

    useEffect(() => {
        setRequest((prev) => (prev.filters === debouncedFilters ? prev : { page: 0, filters: debouncedFilters }));
    }, [debouncedFilters]);

    useEffect(() => {
        if (!enabled) return undefined;
        let isCurrent = true;

        const fetchUsers = async () => {
            try {
                const { data } = await api.get(`/api/users?${buildQuery(request)}`);
                if (!isCurrent) return;
                setError('');
                if (data.totalPages > 0 && request.page >= data.totalPages) {
                    setRequest({ ...request, page: data.totalPages - 1 });
                    return;
                }
                setUsers(data.content || []);
                setPagination({ currentPage: data.number, totalPages: data.totalPages });
            } catch (err) {
                if (isCurrent) setError('Error al cargar usuarios');
            }
        };

        fetchUsers();
        return () => { isCurrent = false; };
    }, [enabled, request]);

    const setFilter = (name, value) => setFilters((prev) => ({ ...prev, [name]: value }));
    const clearFilters = () => setFilters({ ...NO_FILTERS });
    const changePage = (page) => setRequest((prev) => ({ ...prev, page }));
    const reload = () => setRequest((prev) => ({ ...prev }));

    return { users, pagination, error, filters, setFilter, clearFilters, changePage, reload };
};
