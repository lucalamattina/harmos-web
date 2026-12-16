import { useState } from 'react';
import { doctorChip, patientChip } from '../NameFilter/PersonFilters';
import { searchDoctors, searchPatients, useNameSearch } from '../NameFilter/useNameSearch';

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
        doctorSearch.choose('');
        setSelectedDoctor(null);
    };

    const clear = () => {
        doctorSearch.choose('');
        patientSearch.choose('');
        setSelectedDoctor(null);
        setSelectedPatient(null);
        setOnlyMine(false);
    };

    const mineChip = showMineChip ? {
        label: `${currentUser.name || 'Mis horarios'} (vos)`,
        removeLabel: 'Quitar filtro de mis horarios',
        onRemove: () => changeOnlyMine(false),
    } : null;
    const chips = {
        patient: patientChip(selectedPatient, () => setSelectedPatient(null)),
        doctor: mineChip || doctorChip(selectedDoctor, () => setSelectedDoctor(null)),
    };
    const activeChips = [chips.patient, chips.doctor].filter(Boolean);

    return {
        doctorSearch,
        patientSearch,
        setSelectedDoctor,
        selectedPatient,
        setSelectedPatient,
        doctorId: showMineChip ? currentUser.id : selectedDoctor?.id,
        showMineChip,
        changeOnlyMine,
        clear,
        chips,
        activeChips,
    };
};
