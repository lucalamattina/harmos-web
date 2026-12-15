export const patientName = ({ patient }) => (patient ? `${patient.firstName} ${patient.lastName}` : 'N/A');
