import { useCallback, useState } from 'react';
import api from '../../api/api';

const NO_FILTERS = { name: '', email: '', specialty: '' };

export const useAdminUsers = ({ onError }) => {
    const [users, setUsers] = useState([]);
    const [pagination, setPagination] = useState({ currentPage: 0, totalPages: 0, pageSize: 10 });
    const [filters, setFilters] = useState(NO_FILTERS);
    const { pageSize } = pagination;

    const fetchUsers = useCallback(async (page = 0, { name, email, specialty } = NO_FILTERS) => {
        try {
            const query = new URLSearchParams();
            if (email) query.append('email', email);
            if (name) query.append('name', name);
            if (specialty) query.append('specialties', specialty);
            query.append('page', page);
            query.append('size', pageSize);
            const { data } = await api.get(`/api/users?${query.toString()}`);
            setUsers(data.content || []);
            setPagination({ currentPage: data.number, totalPages: data.totalPages, pageSize: data.size });
        } catch (err) {
            onError('Error al cargar usuarios');
        }
    }, [pageSize, onError]);

    const setFilter = (name, value) => setFilters((prev) => ({ ...prev, [name]: value }));
    const clearFilters = () => setFilters({ ...NO_FILTERS });

    return { users, pagination, filters, setFilter, clearFilters, fetchUsers };
};
