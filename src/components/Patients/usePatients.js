import { useState, useEffect, useCallback } from 'react';
import api from '../../api/api';
import { PATIENT_SORT } from '../../api/patients';

const PAGE_SIZE = 10;

export const usePatients = ({ isAdmin, currentUser, onReload }) => {
    const [patients, setPatients] = useState([]);
    const [filteredPatients, setFilteredPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [searchTerm, setSearchTerm] = useState('');
    const [doctorFilterTerm, setDoctorFilterTerm] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('');
    const [selectedSpecialty, setSelectedSpecialty] = useState('');
    // Admins have no patients or schedules of their own, so they start seeing everyone.
    const [onlyMine, setOnlyMine] = useState(!isAdmin);

    const [currentPage, setCurrentPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);

    const myId = onlyMine ? currentUser?.id : null;

    const fetchPatients = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            params.append('page', currentPage);
            params.append('size', PAGE_SIZE);
            PATIENT_SORT.forEach(([key, value]) => params.append(key, value));

            if (searchTerm) {
                params.append('name', searchTerm);
            }
            if (myId) {
                params.append('doctorId', myId);
            } else if (doctorFilterTerm) {
                params.append('doctor', doctorFilterTerm);
            }
            if (selectedStatus) {
                params.append('status', selectedStatus);
            }
            if (selectedSpecialty) {
                params.append('specialty', selectedSpecialty);
            }

            const response = await api.get(`/api/patients?${params.toString()}`);
            console.log(response.data.content);
            const patientsData = response.data.content || [];
            setPatients(patientsData);
            setFilteredPatients(patientsData);
            setTotalPages(response.data.totalPages);
            setLoading(false);
        } catch (err) {
            setError('Error al cargar los pacientes');
            setLoading(false);
        }
    }, [currentPage, searchTerm, doctorFilterTerm, selectedStatus, selectedSpecialty, myId]);

    useEffect(() => {
        fetchPatients();
        onReload();
    }, [fetchPatients, onReload]);

    const debouncedSearch = useCallback(
        (term) => {
            if (term.trim() === '') {
                setFilteredPatients(patients);
            } else {
                const filtered = patients.filter(patient =>
                    (`${patient.firstName} ${patient.lastName}`).toLowerCase().includes(term.toLowerCase())
                );
                setFilteredPatients(filtered);
            }
        },
        [patients]
    );

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            debouncedSearch(searchTerm);
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchTerm, debouncedSearch]);

    const filters = {
        name: searchTerm,
        doctor: doctorFilterTerm,
        status: selectedStatus,
        specialty: selectedSpecialty,
    };
    const filterSetters = {
        name: setSearchTerm,
        doctor: setDoctorFilterTerm,
        status: setSelectedStatus,
        specialty: setSelectedSpecialty,
    };
    const setFilter = (name, value) => {
        filterSetters[name](value);
        setCurrentPage(0);
    };

    const changeOnlyMine = (value) => {
        setOnlyMine(value);
        setDoctorFilterTerm('');
        setCurrentPage(0);
    };

    const showMineChip = onlyMine && currentUser?.id != null;

    const activeFilterCount = [showMineChip || doctorFilterTerm, searchTerm, selectedSpecialty, selectedStatus]
        .filter(Boolean).length;

    const clearFilters = () => {
        setSearchTerm('');
        setDoctorFilterTerm('');
        setOnlyMine(false);
        setSelectedSpecialty('');
        setSelectedStatus('');
        setCurrentPage(0);
    };

    return {
        patients: filteredPatients,
        loading,
        error,
        setError,
        filters,
        setFilter,
        showMineChip,
        changeOnlyMine,
        activeFilterCount,
        clearFilters,
        currentPage,
        setCurrentPage,
        totalPages,
        fetchPatients,
    };
};
