import fs from 'fs';
import path from 'path';
import postcss from 'postcss';

// In CRA all CSS is global: a rule like `.btn-primary { … }` in one screen's CSS
// changes the buttons of the whole app. In component CSS, a rule on a Bootstrap
// class must be scoped behind a class of its own (for example
// `.profile-container .btn-primary`). Global rules go in index.css.
const BOOTSTRAP_CLASS = new RegExp('^\\.(' + [
    'btn', 'btn-(primary|secondary|success|danger|warning|info|light|dark|link|outline-[a-z]+|sm|lg|close|check|toolbar|group[a-z-]*)',
    'form-(control|label|select|check[a-z-]*|text|range|floating|switch)', 'input-group[a-z-]*', 'is-(in)?valid', '(in)?valid-feedback',
    'modal(-(dialog|content|header|body|footer|title|lg|sm|xl|backdrop|dialog-(centered|scrollable)))?',
    'card(-(header|body|footer|title|subtitle|text|img[a-z-]*))?', 'table(-[a-z-]+)?', 'alert(-[a-z-]+)?', 'badge',
    'row', 'col(-[a-z0-9-]+)?', 'd-[a-z-]+', 'text-[a-z-]+', 'bg-[a-z-]+', 'fw-[a-z]+', 'fs-[0-9]',
    '[mp][tbsexy]?-[0-5n]', '[mp][tbsexy]?-auto', 'shadow(-[a-z]+)?', 'rounded(-[a-z0-9-]+)?', 'border(-[a-z0-9-]+)?',
    'small', 'lead', 'list-unstyled', 'collapse', 'show', 'active', 'disabled',
    'dropdown(-[a-z-]+)?', 'nav', 'nav-(link|item|tabs|pills|fill)', 'navbar(-(brand|nav|toggler|collapse|expand[a-z-]*|light|dark|text))?',
    'list-group[a-z-]*', 'pagination(-[a-z]+)?', 'page-(item|link)', 'progress(-bar)?', 'spinner-[a-z-]+', 'container(-fluid)?',
    // Font Awesome is not Bootstrap, but it is global too.
    'fa-[a-z-]+',
].join('|') + ')$');

// Loose = the first compound of the selector only has Bootstrap classes.
// `button.btn` or `.btn:not(.x)` count; `.card-header.profile-header`,
// `.dropdown-toggle#id` or `.profile-container .btn` don't.
const isLoose = (selector) => {
    // Whatever is inside parentheses (:not(...), :has(...)) is ignored.
    const first = selector.trim().split(/\s*[\s>+~]\s*/)[0].replace(/\([^)]*\)/g, '');
    const classes = first.match(/\.[\w-]+/g);
    return !!classes && !first.includes('#') && classes.every((c) => BOOTSTRAP_CLASS.test(c));
};

// Known debt: loose rules per file that predate this test. The count can only go down;
// when you fix a file, lower its number (or remove it) so it can't grow back.
const KNOWN = {
};

const cssFiles = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return cssFiles(full);
        return entry.name.endsWith('.css') ? [full] : [];
    });

const insideKeyframes = (node) => {
    for (let parent = node.parent; parent; parent = parent.parent) {
        if (parent.type === 'atrule' && /keyframes$/.test(parent.name)) return true;
    }
    return false;
};

const looseRules = () => {
    const found = {};
    ['components', 'containers'].forEach((root) => {
        cssFiles(path.join(__dirname, root)).forEach((file) => {
            const rel = path.relative(__dirname, file);
            postcss.parse(fs.readFileSync(file, 'utf8')).walkRules((rule) => {
                if (insideKeyframes(rule)) return;
                rule.selectors.forEach((selector) => {
                    if (isLoose(selector)) {
                        (found[rel] = found[rel] || []).push(selector.trim());
                    }
                });
            });
        });
    });
    return found;
};

describe('scoped component CSS', () => {
    const found = looseRules();

    it('adds no loose rules on Bootstrap classes', () => {
        const over = Object.entries(found)
            .filter(([file, selectors]) => selectors.length > (KNOWN[file] ?? 0))
            .map(([file, selectors]) => ({ file, allowed: KNOWN[file] ?? 0, selectors }));
        expect(over).toEqual([]);
    });

    it('keeps the known debt up to date', () => {
        const stale = Object.entries(KNOWN)
            .filter(([file, allowed]) => (found[file]?.length ?? 0) < allowed)
            .map(([file, allowed]) => ({ file, allowed, actual: found[file]?.length ?? 0 }));
        expect(stale).toEqual([]);
    });
});

// @keyframes names are global too: if two files define the same name, the one
// loaded last wins on every screen.
describe('@keyframes names are unique', () => {
    it('does not define the same @keyframes in two places', () => {
        const where = {};
        cssFiles(__dirname).forEach((file) => {
            postcss.parse(fs.readFileSync(file, 'utf8')).walkAtRules(/keyframes$/, (rule) => {
                (where[rule.params] = where[rule.params] || []).push(path.relative(__dirname, file));
            });
        });
        const repeated = Object.entries(where).filter(([, files]) => files.length > 1);
        expect(repeated).toEqual([]);
    });
});
