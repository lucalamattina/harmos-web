import fs from 'fs';
import path from 'path';

// Bootstrap must load before the app's own CSS, so that our rules win on an
// equal selector without !important.
test('Bootstrap is imported before the app stylesheets', () => {
    const source = fs.readFileSync(path.join(__dirname, 'index.js'), 'utf8');
    const position = (file) => source.indexOf(`import "${file}"`);
    const bootstrap = position('bootstrap/dist/css/bootstrap.min.css');
    expect(bootstrap).toBeGreaterThan(-1);
    expect(position('bootstrap-icons/font/bootstrap-icons.css')).toBeGreaterThan(bootstrap);
    expect(position('./index.css')).toBeGreaterThan(bootstrap);
    expect(position('./index.css')).toBeLessThan(source.indexOf('import App'));
});
