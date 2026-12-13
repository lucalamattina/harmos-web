import { format } from 'date-fns';

/**
 * Builds a calendar event with the same shape for schedules loaded from the API
 * and schedules just created, so the detail modal always has patient and time.
 */
export function buildCalendarEvent({ id, doctorName, patientName, start, end }) {
    return {
        id,
        title: doctorName,
        doctorName,
        start,
        end,
        patientName,
        scheduleTime: `${format(start, 'HH:mm')} - ${format(end, 'HH:mm')}`,
    };
}

export function cardTitle(event, cardLabel) {
    return cardLabel === 'patient' ? event.patientName : event.doctorName;
}
