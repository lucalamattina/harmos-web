import { useCallback, useEffect, useState } from 'react';
import api from '../../api/api';

const PAGE_SIZE = 10;

export const useAnnouncements = () => {
    const [announcements, setAnnouncements] = useState([]);
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchAnnouncements = useCallback(async () => {
        try {
            const { data } = await api.get(`/api/announcements?page=${page}&size=${PAGE_SIZE}`);
            setAnnouncements(data.content || []);
            setTotalPages(data.totalPages || 1);
        } catch (err) {
            setError('Error al cargar los anuncios');
        }
        setLoading(false);
    }, [page]);

    useEffect(() => {
        fetchAnnouncements();
    }, [fetchAnnouncements]);

    return { announcements, page, setPage, totalPages, loading, error, setError, fetchAnnouncements };
};
