import React from 'react';
import { render, screen } from '@testing-library/react';
import ScheduleCalendar from './ScheduleCalendar';

const monday = new Date(2026, 11, 14);
const event = (id, patientName) => ({
    id, doctorName: 'Sofía Bianchi', patientName,
    start: new Date(2026, 11, 15, 10, 0), end: new Date(2026, 11, 15, 11, 0),
});
const calendar = (events) => (
    <ScheduleCalendar
        events={events} date={monday} cardLabel="patient" isMobile={false} selectable
        onSelectEvent={() => {}} onSelectSlot={() => {}}
    />
);

test('keeps the same calendar when a schedule is added or removed', () => {
    const { container, rerender } = render(calendar([event(1, 'Juan Gómez')]));
    const first = container.querySelector('.rbc-calendar');

    rerender(calendar([event(1, 'Juan Gómez'), event(2, 'Renata Aguirre')]));
    expect(screen.getByText('Renata Aguirre')).toBeInTheDocument();
    expect(container.querySelector('.rbc-calendar')).toBe(first);

    rerender(calendar([event(2, 'Renata Aguirre')]));
    expect(screen.queryByText('Juan Gómez')).not.toBeInTheDocument();
    expect(container.querySelector('.rbc-calendar')).toBe(first);
});
