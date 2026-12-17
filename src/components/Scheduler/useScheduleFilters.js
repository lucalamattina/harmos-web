import { useState } from 'react';
import { doctorChip, mineChip, patientChip } from '../NameFilter/PersonFilters';
import { searchDoctors, searchPatients, useNameSearch } from '../NameFilter/useNameSearch';

export const useScheduleFilters = ({ isAdmin, currentUser }) => {
    const doctorSearch = useNameSearch(searchDoctors);
    const patientSearch = useNameSearch(searchPatients);
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [selectedPatient, setSelectedPatient] = useState(null);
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

    const chips = {
        patient: patientChip(selectedPatient, () => setSelectedPatient(null)),
        doctor: showMineChip
            ? mineChip(currentUser, 'horarios', () => changeOnlyMine(false))
            : doctorChip(selectedDoctor, () => setSelectedDoctor(null), currentUser),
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
