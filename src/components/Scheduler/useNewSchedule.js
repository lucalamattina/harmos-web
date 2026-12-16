import { useState } from 'react';
import { createSchedule } from '../../api/api';
import { apiErrorMessage } from '../../utils/apiErrors';
import { buildCalendarEvent } from './scheduleEvents';
import { scheduleTimeError } from './scheduleHours';
import { searchDoctors, searchPatients, useNameSearch } from '../NameFilter/useNameSearch';

const DAYS_OF_WEEK = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
const EMPTY = { start: null, end: null, doctor: null, patient: null };

export const useNewSchedule = ({ onCreated }) => {
    const [show, setShow] = useState(false);
    const [values, setValues] = useState(EMPTY);
    const [error, setError] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const doctorSearch = useNameSearch(searchDoctors);
    const patientSearch = useNameSearch(searchPatients);

    const setValue = (name, value) => setValues((prev) => ({ ...prev, [name]: value }));

    const open = ({ start, end }) => {
        setShow(true);
        setValues({ ...EMPTY, start, end });
        setError('');
    };

    const close = () => {
        setValues(EMPTY);
        doctorSearch.choose('');
        patientSearch.choose('');
        setError('');
        setShow(false);
    };

    const save = async () => {
        const { start, end, doctor, patient } = values;
        setError('');
        if (!doctor || !patient || !start || !end) {
            setError("Completá todos los campos: terapeuta, paciente y horario.");
            return;
        }
        const timeError = scheduleTimeError(start, end);
        if (timeError) {
            setError(timeError);
            return;
        }

        setIsSaving(true);
        try {
            const created = await createSchedule({
                dayOfWeek: DAYS_OF_WEEK[start.getDay()],
                hourFrom: start.getHours(),
                minuteFrom: start.getMinutes(),
                hourTo: end.getHours(),
                minuteTo: end.getMinutes(),
                doctorUserId: doctor.id,
                patientId: patient.id,
            });
            onCreated(buildCalendarEvent({
                id: created.id,
                doctorName: doctor.name || `${doctor.firstName} ${doctor.lastName}`,
                patientName: `${patient.firstName} ${patient.lastName}`,
                start,
                end,
            }));
            close();
        } catch (err) {
            setError(apiErrorMessage(err, 'Error al crear el horario. Revisá los datos.'));
        } finally {
            setIsSaving(false);
        }
    };

    return { show, values, setValue, error, isSaving, doctorSearch, patientSearch, open, close, save };
};
