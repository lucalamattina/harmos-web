import fs from 'fs';
import path from 'path';

// Bootstrap must load before the app's own CSS, so that our rules win on an
// equal selector without !important.
test('Bootstrap is imported before the app stylesheets', () => {
    const source = fs.readFileSync(path.join(__dirname, 'index.js'), 'utf8');
    const position = (file) => source.search(new RegExp(`import\\s+['"]${file.replace(/[./]/g, '\\$&')}['"]`));
    const bootstrap = position('bootstrap/dist/css/bootstrap.min.css');
    expect(bootstrap).toBeGreaterThan(-1);
    for (const file of ['bootstrap-icons/font/bootstrap-icons.css', './index.css', './styles/shared.css']) {
        expect(position(file)).toBeGreaterThan(bootstrap);
    }
    expect(position('./styles/shared.css')).toBeLessThan(source.indexOf('import App'));
});
