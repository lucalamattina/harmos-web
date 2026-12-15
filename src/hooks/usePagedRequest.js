import { useCallback, useEffect, useState } from 'react';
import { useDebounce } from './useDebounce';

const FILTER_DELAY_MS = 300;

export const usePagedRequest = (initialFilters) => {
    const [filters, setFilters] = useState(initialFilters);
    const debouncedFilters = useDebounce(filters, FILTER_DELAY_MS);
    const [request, setRequest] = useState({ page: 0, filters });

    useEffect(() => {
        setRequest((prev) => (prev.filters === debouncedFilters ? prev : { page: 0, filters: debouncedFilters }));
    }, [debouncedFilters]);

    const changePage = useCallback((page) => setRequest((prev) => ({ ...prev, page })), []);
    const reload = useCallback(() => setRequest((prev) => ({ ...prev })), []);

    return { filters, setFilters, request, changePage, reload };
};

export const fallbackPage = ({ page, items, totalPages }) => {
    if (page === 0 || items.length > 0) return null;
    return totalPages > 0 ? Math.min(totalPages, page) - 1 : page - 1;
};
