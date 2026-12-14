import fs from 'fs';
import path from 'path';
import postcss from 'postcss';

// En CRA todo el CSS es global: una regla como `.btn-primary { … }` en el CSS de
// una pantalla cambia los botones de toda la app. En los CSS de componentes,
// una regla sobre una clase de Bootstrap tiene que ir detrás de una clase propia
// (por ejemplo `.profile-container .btn-primary`). Lo global va en index.css.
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
    // Font Awesome no es Bootstrap, pero también es global.
    'fa-[a-z-]+',
].join('|') + ')$');

// Suelta = el primer tramo del selector sólo tiene clases de Bootstrap.
// `button.btn` o `.btn:not(.x)` cuentan; `.card-header.profile-header`,
// `.dropdown-toggle#id` o `.profile-container .btn` no.
const isLoose = (selector) => {
    // Se ignora lo que va entre paréntesis (:not(...), :has(...)).
    const first = selector.trim().split(/\s*[\s>+~]\s*/)[0].replace(/\([^)]*\)/g, '');
    const classes = first.match(/\.[\w-]+/g);
    return !!classes && !first.includes('#') && classes.every((c) => BOOTSTRAP_CLASS.test(c));
};

// Deuda conocida: reglas sueltas que ya existían. El número sólo puede bajar.
// Cuando arregles un archivo, bajá su número (o borralo) para que no vuelva a subir.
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

describe('CSS de componentes con alcance', () => {
    const found = looseRules();

    it('no suma reglas sueltas sobre clases de Bootstrap', () => {
        const over = Object.entries(found)
            .filter(([file, selectors]) => selectors.length > (KNOWN[file] ?? 0))
            .map(([file, selectors]) => ({ file, permitidas: KNOWN[file] ?? 0, selectors }));
        expect(over).toEqual([]);
    });

    it('tiene la deuda conocida al día', () => {
        const stale = Object.entries(KNOWN)
            .filter(([file, allowed]) => (found[file]?.length ?? 0) < allowed)
            .map(([file, allowed]) => ({ file, permitidas: allowed, hay: found[file]?.length ?? 0 }));
        expect(stale).toEqual([]);
    });
});

// Los nombres de @keyframes también son globales: si dos archivos definen el
// mismo nombre, gana el último que se cargó en todas las pantallas.
describe('@keyframes sin nombres repetidos', () => {
    it('no define el mismo @keyframes en dos lugares', () => {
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
