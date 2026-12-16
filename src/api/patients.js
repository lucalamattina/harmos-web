export const patientSort = (direction = 'asc') => [['sort', `lastName,${direction}`], ['sort', `firstName,${direction}`]];

export const PATIENT_SORT = patientSort();
