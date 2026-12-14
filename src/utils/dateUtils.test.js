import { formatNumericDate, formatRelativeDate } from './dateUtils';

describe('formatNumericDate', () => {
    it('formats the date as dd/mm/yyyy without the time', () => {
        expect(formatNumericDate('2026-12-12T19:02:00')).toBe('12/12/2026');
    });
});

describe('formatRelativeDate', () => {
    beforeEach(() => {
        jest.useFakeTimers().setSystemTime(new Date('2026-12-14T12:00:00'));
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('is relative for dates within the last week', () => {
        expect(formatRelativeDate('2026-12-12T11:00:00')).toBe('Hace 2 días');
    });

    it('falls back to the numeric date after a week', () => {
        expect(formatRelativeDate('2026-11-25T16:01:00')).toBe('25/11/2026');
    });
});
