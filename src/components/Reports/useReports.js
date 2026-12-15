import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../../api/api';

const PAGE_SIZE = 10;

export const useReports = (onReload) => {
    const onReloadRef = useRef(onReload);
    onReloadRef.current = onReload;

    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [tableLoading, setTableLoading] = useState(false);
    const [error, setError] = useState(null);

    const [searchTerm, setSearchTerm] = useState('');
    const [selectedPatient, setSelectedPatient] = useState('');
    const [selectedSpecialty, setSelectedSpecialty] = useState('');
    const [selectedDoctor, setSelectedDoctor] = useState('');

    const [currentPage, setCurrentPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);
    const [isFilterChange, setIsFilterChange] = useState(false);

    const [sortBy, setSortBy] = useState('date');
    const [sortDirection, setSortDirection] = useState('desc');

    const fetchReports = useCallback(async (page = 0) => {
        try {
            if (loading) {
                setLoading(true);
            } else {
                setTableLoading(true);
            }

            const params = new URLSearchParams();
            params.append('page', page.toString());
            params.append('size', PAGE_SIZE.toString());
            params.append('sortBy', sortBy);
            params.append('sortDirection', sortDirection);

            if (selectedPatient) params.append('patientId', selectedPatient);
            if (selectedSpecialty) params.append('specialtyId', selectedSpecialty);
            if (selectedDoctor) params.append('doctorId', selectedDoctor);
            if (searchTerm.trim()) params.append('title', searchTerm.trim());

            const response = await api.get(`/api/reports/all?${params.toString()}`);

            const responseData = response.data;
            if (responseData && Array.isArray(responseData.reports)) {
                setReports(responseData.reports);
                setTotalPages(responseData.totalPages || 0);
                setTotalElements(responseData.totalElements || 0);
                setCurrentPage(responseData.currentPage || 0);
            } else {
                setReports([]);
                setTotalPages(0);
                setTotalElements(0);
            }
        } catch (err) {
            console.error('Error al cargar reportes:', err);
            setError('Error al cargar los reportes');
            setReports([]);
            setTotalPages(0);
            setTotalElements(0);
        } finally {
            setLoading(false);
            setTableLoading(false);
        }
    }, [selectedPatient, selectedSpecialty, selectedDoctor, searchTerm, sortBy, sortDirection, loading]);

    useEffect(() => {
        onReloadRef.current();
        fetchReports(0);
    }, [fetchReports]);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            setIsFilterChange(true);
            setCurrentPage(0);
            fetchReports(0);
            setIsFilterChange(false);
        }, searchTerm ? 500 : 0);

        return () => clearTimeout(timeoutId);
    }, [selectedPatient, selectedSpecialty, selectedDoctor, searchTerm, sortBy, sortDirection, fetchReports]);

    // Page changes fetch here, unless the change came from a filter.
    useEffect(() => {
        if (!isFilterChange) {
            fetchReports(currentPage);
        }
    }, [currentPage, fetchReports, isFilterChange]);

    const filters = {
        title: searchTerm,
        patientId: selectedPatient,
        specialtyId: selectedSpecialty,
        doctorId: selectedDoctor,
    };
    const filterSetters = {
        title: setSearchTerm,
        patientId: setSelectedPatient,
        specialtyId: setSelectedSpecialty,
        doctorId: setSelectedDoctor,
    };
    const setFilter = (name, value) => filterSetters[name](value);

    const activeFilterCount = Object.values(filters).filter(Boolean).length;

    const clearFilters = useCallback(() => {
        setSearchTerm('');
        setSelectedPatient('');
        setSelectedSpecialty('');
        setSelectedDoctor('');
        setCurrentPage(0);
    }, []);

    return {
        reports,
        loading,
        tableLoading,
        error,
        setError,
        filters,
        setFilter,
        activeFilterCount,
        clearFilters,
        sortBy,
        sortDirection,
        setSortBy,
        setSortDirection,
        currentPage,
        setCurrentPage,
        totalPages,
        totalElements,
        fetchReports,
    };
};
