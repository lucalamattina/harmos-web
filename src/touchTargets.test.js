import fs from 'fs';
import path from 'path';
import postcss from 'postcss';

const MIN_HEIGHT = 44;
const MIN_WIDTH = 36;
const SMALLER_ON_PURPOSE = {
    '.filter-chip button': 32,
    '.card-label-switch button': 36,
};

const cssFiles = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return cssFiles(full);
        return entry.name.endsWith('.css') ? [full] : [];
    });

const appliesOnPhones = (node) => {
    for (let parent = node.parent; parent; parent = parent.parent) {
        if (parent.type !== 'atrule' || parent.name !== 'media') continue;
        if (/pointer:\s*coarse/.test(parent.params)) return true;
        const maxWidth = parent.params.match(/max-width:\s*(\d+)px/);
        if (maxWidth && Number(maxWidth[1]) <= 768) return true;
    }
    return false;
};

const phoneButtonSizes = () => {
    const sizes = [];
    cssFiles(__dirname).forEach((file) => {
        postcss.parse(fs.readFileSync(file, 'utf8')).walkDecls(/^(min-)?(height|width)$/, (decl) => {
            const selector = decl.parent.selector;
            if (!selector || !/\.btn|button/.test(selector) || /svg/.test(selector)) return;
            if (!decl.value.endsWith('px') || !appliesOnPhones(decl)) return;
            sizes.push({
                file: path.relative(__dirname, file),
                selector: selector.replace(/\s+/g, ' '),
                prop: decl.prop,
                px: parseFloat(decl.value),
            });
        });
    });
    return sizes;
};

describe('touch targets on phones', () => {
    const sizes = phoneButtonSizes();

    it('finds button rules to check', () => {
        expect(sizes.length).toBeGreaterThan(0);
    });

    it('keeps buttons at least 44px tall', () => {
        const tooShort = sizes.filter(
            ({ prop, selector, px }) => prop.endsWith('height') && px < (SMALLER_ON_PURPOSE[selector] ?? MIN_HEIGHT)
        );
        expect(tooShort).toEqual([]);
    });

    it('keeps buttons at least 36px wide', () => {
        const tooNarrow = sizes.filter(
            ({ prop, selector, px }) => prop.endsWith('width') && px < (SMALLER_ON_PURPOSE[selector] ?? MIN_WIDTH)
        );
        expect(tooNarrow).toEqual([]);
    });
});
