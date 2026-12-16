import { CLOSING_HOUR, OPENING_HOUR, scheduleTimeError } from './scheduleHours';

const at = (time) => new Date(`2026-12-15T${time}:00`);
const ORDER = 'La hora de fin tiene que ser posterior a la de inicio.';
const RANGE = 'El horario tiene que estar entre las 08:00 y las 20:00.';

test('uses the same hours as the API', () => {
    expect([OPENING_HOUR, CLOSING_HOUR]).toEqual([8, 20]);
});

test.each([
    ['09:00', '09:45', null],
    ['08:00', '20:00', null],
    ['15:00', '14:00', ORDER],
    ['15:00', '15:00', ORDER],
    ['19:00', '00:00', ORDER],
    ['07:59', '09:00', RANGE],
    ['19:30', '20:01', RANGE],
    ['21:00', '22:00', RANGE],
])('from %s to %s: %s', (from, to, error) => {
    expect(scheduleTimeError(at(from), at(to))).toBe(error);
});
