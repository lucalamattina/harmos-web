import React from 'react';
import NameFilter from './NameFilter';
import { doctorLabel, patientName } from './SearchResults';

export const patientChip = (patient, onRemove) => patient && {
    label: patientName(patient),
    removeLabel: 'Quitar filtro de paciente',
    onRemove,
};

export const doctorChip = (doctor, onRemove, currentUser) => doctor && {
    label: doctor.id === currentUser?.id ? `${doctor.name} (vos)` : doctor.name,
    removeLabel: 'Quitar filtro de terapeuta',
    onRemove,
};

export const mineChip = (currentUser, noun, onRemove) => ({
    label: `${currentUser.name || `Mis ${noun}`} (vos)`,
    removeLabel: `Quitar filtro de mis ${noun}`,
    onRemove,
});

export const PatientNameFilter = (props) => (
    <NameFilter
        label="Paciente"
        icon="bi-search"
        placeholder="Buscar por nombre de paciente..."
        getLabel={patientName}
        {...props}
    />
);

export const DoctorNameFilter = (props) => (
    <NameFilter
        label="Terapeuta"
        icon="bi-person"
        placeholder="Buscar por nombre de terapeuta..."
        getLabel={doctorLabel}
        {...props}
    />
);
