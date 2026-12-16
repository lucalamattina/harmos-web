// The API rejects schedules outside this range (ScheduleService in harmos-api).
export const OPENING_HOUR = 8;
export const CLOSING_HOUR = 20;

const label = (hour) => `${String(hour).padStart(2, '0')}:00`;
const minutesOf = (date) => date.getHours() * 60 + date.getMinutes();

/** The reason why a schedule cannot have these times, or null when they are valid. */
export function scheduleTimeError(start, end) {
    const from = minutesOf(start);
    const to = minutesOf(end);
    if (to <= from) return 'La hora de fin tiene que ser posterior a la de inicio.';
    if (from < OPENING_HOUR * 60 || to > CLOSING_HOUR * 60) {
        return `El horario tiene que estar entre las ${label(OPENING_HOUR)} y las ${label(CLOSING_HOUR)}.`;
    }
    return null;
}
