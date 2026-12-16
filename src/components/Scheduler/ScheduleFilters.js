import React from 'react';
import { FilterField } from '../FilterCard/FilterCard';
import { DoctorNameFilter, PatientNameFilter } from '../NameFilter/PersonFilters';

const ScheduleFilters = ({ filters, canFilterMine }) => (
    <>
        <FilterField lg={6}>
            <PatientNameFilter
                search={filters.patientSearch}
                onSelect={filters.setSelectedPatient}
                chip={filters.chips.patient}
            />
        </FilterField>
        <FilterField lg={6}>
            <DoctorNameFilter
                search={filters.doctorSearch}
                onSelect={filters.setSelectedDoctor}
                chip={filters.chips.doctor}
                onShowMine={canFilterMine && !filters.showMineChip ? () => filters.changeOnlyMine(true) : undefined}
            />
        </FilterField>
    </>
);

export default ScheduleFilters;
