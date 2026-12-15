import { containsText } from './text';

describe('containsText', () => {
    it('ignores accents and case in the text and in the term', () => {
        expect(containsText('Psicología', 'psicologia')).toBe(true);
        expect(containsText('Psicologia', 'PSICOLOGÍA')).toBe(true);
        expect(containsText('NÚÑEZ', 'nunez')).toBe(true);
    });

    it('matches everything with an empty term and rejects other texts', () => {
        expect(containsText('Psicología', '')).toBe(true);
        expect(containsText('Psicología', 'fono')).toBe(false);
    });
});
