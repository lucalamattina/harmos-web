import { buildCalendarEvent, cardTitle } from './scheduleEvents';

describe('buildCalendarEvent', () => {
    it('builds the same event shape for loaded and newly created schedules', () => {
        const start = new Date(2026, 11, 7, 10, 0);
        const end = new Date(2026, 11, 7, 11, 0);

        expect(buildCalendarEvent({ id: 7, doctorName: 'Ana Pérez', patientName: 'Juan Gómez', start, end }))
            .toEqual({ id: 7, title: 'Ana Pérez', doctorName: 'Ana Pérez', start, end, patientName: 'Juan Gómez', scheduleTime: '10:00 - 11:00' });
    });
});

describe('cardTitle', () => {
    const event = { doctorName: 'Ana Pérez', patientName: 'Juan Gómez' };

    it('shows the therapist or the patient depending on the selected label', () => {
        expect(cardTitle(event, 'doctor')).toBe('Ana Pérez');
        expect(cardTitle(event, 'patient')).toBe('Juan Gómez');
    });
});
