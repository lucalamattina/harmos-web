import { useState } from 'react';
import { searchDoctors, searchPatients, useNameSearch } from './useNameSearch';

export const useScheduleFilters = ({ isAdmin, currentUser }) => {
    const doctorSearch = useNameSearch(searchDoctors);
    const patientSearch = useNameSearch(searchPatients);
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [selectedPatient, setSelectedPatient] = useState(null);
    // Admins have no patients or schedules of their own, so they start seeing everyone.
    const [onlyMine, setOnlyMine] = useState(!isAdmin);

    const showMineChip = onlyMine && currentUser?.id != null;

    const changeOnlyMine = (value) => {
        setOnlyMine(value);
        doctorSearch.setTerm('');
        setSelectedDoctor(null);
        doctorSearch.clearResults();
    };

    const clear = () => {
        doctorSearch.setTerm('');
        patientSearch.setTerm('');
        setSelectedDoctor(null);
        setSelectedPatient(null);
        setOnlyMine(false);
    };

    return {
        doctorSearch,
        patientSearch,
        selectedDoctor,
        setSelectedDoctor,
        selectedPatient,
        setSelectedPatient,
        doctorId: showMineChip ? currentUser.id : selectedDoctor?.id,
        showMineChip,
        changeOnlyMine,
        clear,
        activeCount: [showMineChip || selectedDoctor, selectedPatient].filter(Boolean).length,
    };
};
