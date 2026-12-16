import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../../api/api';
import { fallbackPage } from '../../hooks/usePagedRequest';

const PAGE_SIZE = 10;

export const useAnnouncements = () => {
    const [announcements, setAnnouncements] = useState([]);
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [fetching, setFetching] = useState(true);
    const [error, setError] = useState(null);
    const latestFetch = useRef(0);

    const fetchAnnouncements = useCallback(async () => {
        const thisFetch = ++latestFetch.current;
        const isCurrent = () => thisFetch === latestFetch.current;
        setFetching(true);
        try {
            const { data } = await api.get(`/api/announcements?page=${page}&size=${PAGE_SIZE}`);
            if (!isCurrent()) return;
            const items = data.content || [];
            const fallback = fallbackPage({ page, items, totalPages: data.totalPages });
            if (fallback !== null) {
                setPage(fallback);
                return;
            }
            setAnnouncements(items);
            setTotalPages(data.totalPages || 1);
            setError(null);
        } catch (err) {
            if (!isCurrent()) return;
            setError('Error al cargar los anuncios');
        }
        setLoading(false);
        setFetching(false);
    }, [page]);

    useEffect(() => {
        fetchAnnouncements();
    }, [fetchAnnouncements]);

    return { announcements, page, setPage, totalPages, loading, fetching, error, fetchAnnouncements };
};
