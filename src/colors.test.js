import fs from 'fs';
import path from 'path';

const AA_NORMAL_TEXT = 4.5;
const indexCss = fs.readFileSync(path.join(__dirname, 'index.css'), 'utf8');
const cssVariable = (name) => indexCss.match(new RegExp(`${name}:\\s*([^;]+);`))[1];

const toRgb = (hex) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

const luminance = (hex) => {
    const [r, g, b] = toRgb(hex).map((value) => {
        const channel = value / 255;
        return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (one, other) => {
    const [light, dark] = [luminance(one), luminance(other)].sort((a, b) => b - a);
    return (light + 0.05) / (dark + 0.05);
};

const sourceFiles = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return sourceFiles(full);
        return entry.name.endsWith('.js') && !entry.name.endsWith('.test.js') ? [full] : [];
    });

const filesMatching = (pattern) =>
    sourceFiles(__dirname)
        .filter((file) => pattern.test(fs.readFileSync(file, 'utf8')))
        .map((file) => path.relative(__dirname, file));

describe('brand colors', () => {
    test.each([
        ['--harmos-primary', '#FFFFFF'],
        ['--harmos-primary-dark', '#FFFFFF'],
        ['--harmos-primary', '#F8F9FA'],
    ])('%s is readable with %s', (name, other) => {
        expect(contrast(cssVariable(name), other)).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
    });

    test('the rgb variable is the same color as the primary one', () => {
        expect(cssVariable('--harmos-primary-rgb')).toBe(toRgb(cssVariable('--harmos-primary')).join(', '));
    });
});

// View and download are primary, edit and assign are secondary, delete is danger.
describe('color convention', () => {
    test('no button uses a color outside the convention', () => {
        expect(filesMatching(/outline-(warning|info|success)/)).toEqual([]);
    });

    test('no badge uses the light blue of Bootstrap', () => {
        expect(filesMatching(/bg-info|bg="info"/)).toEqual([]);
    });
});
