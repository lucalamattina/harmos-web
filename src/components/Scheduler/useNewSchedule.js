import { useState } from 'react';
import { format } from 'date-fns';
import { createSchedule } from '../../api/api';
import { apiErrorMessage } from '../../utils/apiErrors';
import { buildCalendarEvent, dateInWeek, dayOfWeekOf } from './scheduleEvents';
import { scheduleTimeError } from './scheduleHours';
import { searchDoctors, searchPatients, useNameSearch } from '../NameFilter/useNameSearch';

const EMPTY = { dayOfWeek: '', startTime: '', endTime: '', doctor: null, patient: null };

const slotValues = ({ start, end }) => ({
    dayOfWeek: dayOfWeekOf(start),
    startTime: format(start, 'HH:mm'),
    endTime: format(end, 'HH:mm'),
});

export const useNewSchedule = ({ weekStart, onCreated }) => {
    const [show, setShow] = useState(false);
    const [values, setValues] = useState(EMPTY);
    const [error, setError] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const doctorSearch = useNameSearch(searchDoctors);
    const patientSearch = useNameSearch(searchPatients);

    const setValue = (name, value) => setValues((prev) => ({ ...prev, [name]: value }));

    const open = (slot) => {
        setShow(true);
        setValues(slot ? { ...EMPTY, ...slotValues(slot) } : EMPTY);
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
        const { dayOfWeek, startTime, endTime, doctor, patient } = values;
        setError('');
        if (!doctor || !patient || !dayOfWeek || !startTime || !endTime) {
            setError("Completá todos los campos: terapeuta, paciente, día y horario.");
            return;
        }
        const start = dateInWeek(weekStart, dayOfWeek, startTime);
        const end = dateInWeek(weekStart, dayOfWeek, endTime);
        const timeError = scheduleTimeError(start, end);
        if (timeError) {
            setError(timeError);
            return;
        }

        setIsSaving(true);
        try {
            const created = await createSchedule({
                dayOfWeek,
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
