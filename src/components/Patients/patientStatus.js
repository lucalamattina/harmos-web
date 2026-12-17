export const PATIENT_STATUS = {
    ACTIVE: { label: 'Activo', variant: 'success' },
    INACTIVE: { label: 'Inactivo', variant: 'danger' },
    DISCHARGED: { label: 'Dado de alta', variant: 'secondary' },
    PENDING: { label: 'Pendiente', variant: 'warning' },
    REFERRED: { label: 'Derivado', variant: 'primary' },
};

export const statusVariant = (status) => PATIENT_STATUS[status]?.variant || 'secondary';
export const statusLabel = (status) => PATIENT_STATUS[status]?.label || status;
