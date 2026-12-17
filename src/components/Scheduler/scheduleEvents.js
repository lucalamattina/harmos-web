import { format } from 'date-fns';

const DAY_OFFSETS = {
    MONDAY: 0, TUESDAY: 1, WEDNESDAY: 2, THURSDAY: 3,
    FRIDAY: 4, SATURDAY: 5, SUNDAY: 6,
};

/** The days shown on the calendar. */
export const WORK_DAYS = [
    { value: 'MONDAY', label: 'Lunes' },
    { value: 'TUESDAY', label: 'Martes' },
    { value: 'WEDNESDAY', label: 'Miércoles' },
    { value: 'THURSDAY', label: 'Jueves' },
    { value: 'FRIDAY', label: 'Viernes' },
];

export const dayOfWeekOf = (date) =>
    Object.keys(DAY_OFFSETS).find((day) => DAY_OFFSETS[day] === (date.getDay() + 6) % 7);

/** The date of a weekday and an "HH:mm" time on the week starting on `weekStart` (a Monday). */
export function dateInWeek(weekStart, dayOfWeek, time) {
    const [hours, minutes] = time.split(':').map(Number);
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + DAY_OFFSETS[dayOfWeek]);
    date.setHours(hours, minutes, 0, 0);
    return date;
}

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

/** Places a weekly schedule on the week starting on `weekStart` (a Monday). Null if its day or hours are invalid. */
export function scheduleToEvent(schedule, weekStart) {
    const doctorName = `${schedule.doctor.firstName} ${schedule.doctor.lastName}`;
    const patientName = `${schedule.patient.firstName} ${schedule.patient.lastName}`;

    const dayOffset = DAY_OFFSETS[schedule.dayOfWeek];
    if (dayOffset === undefined) {
        console.warn(`⚠️ dayOfWeek inválido: ${schedule.dayOfWeek}`);
        return null;
    }

    const start = new Date(weekStart);
    start.setDate(weekStart.getDate() + dayOffset);
    const end = new Date(start);
    start.setHours(schedule.hourFrom, schedule.minuteFrom, 0, 0);
    end.setHours(schedule.hourTo, schedule.minuteTo, 0, 0);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        const { hourFrom, minuteFrom, hourTo, minuteTo } = schedule;
        console.warn(`⚠️ Fechas inválidas para horario ${schedule.id}:`, { hourFrom, minuteFrom, hourTo, minuteTo });
        return null;
    }

    return buildCalendarEvent({ id: schedule.id, doctorName, patientName, start, end });
}

export function cardTitle(event, cardLabel) {
    return cardLabel === 'patient' ? event.patientName : event.doctorName;
}
