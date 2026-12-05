import { buildCalendarEvent } from './scheduleEvents';

describe('buildCalendarEvent', () => {
    it('builds the same event shape for loaded and newly created schedules', () => {
        const start = new Date(2026, 11, 7, 10, 0);
        const end = new Date(2026, 11, 7, 11, 0);

        expect(buildCalendarEvent({ id: 7, doctorName: 'Ana Pérez', patientName: 'Juan Gómez', start, end }))
            .toEqual({ id: 7, title: 'Ana Pérez', start, end, patientName: 'Juan Gómez', scheduleTime: '10:00 - 11:00' });
    });
});
