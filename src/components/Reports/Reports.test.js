import React from 'react';
import { act, render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import Reports from './Reports';
import { AuthContext } from '../../context/AuthContext';
import { ConfirmProvider } from '../../context/ConfirmContext';
import api, { getPatients, getUsers } from '../../api/api';

jest.mock('../../api/api', () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
    getPatients: jest.fn(),
    getUsers: jest.fn(),
}));

let mockIsMobile = false;
let mockShowCards = null; // null: same as mockIsMobile
jest.mock('../../hooks/useMobileDetection', () => ({
    useMobileDetection: () => mockIsMobile,
    useCardLayout: () => (mockShowCards ?? mockIsMobile),
}));

const fakeJwt = (payload) => `x.${btoa(JSON.stringify(payload))}.y`;

const renderAs = (isAdmin) =>
    render(
        <AuthContext.Provider value={{ isAdmin, currentUser: { id: 42, name: 'Jurado 1' } }}>
            <ConfirmProvider>
                <Reports />
            </ConfirmProvider>
        </AuthContext.Provider>
    );

const patientListParams = async () => {
    await waitFor(() =>
        expect(api.get.mock.calls.some(([url]) => url.startsWith('/api/patients'))).toBe(true)
    );
    const url = api.get.mock.calls.map(([u]) => u).find((u) => u.startsWith('/api/patients'));
    return new URLSearchParams(url.split('?')[1]);
};

beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(console, 'log').mockImplementation(() => {});
    localStorage.setItem('token', fakeJwt({ sub: '42' }));
    api.get.mockImplementation((url) => {
        if (url.startsWith('/api/reports/all')) return Promise.resolve({ data: { reports: [], totalPages: 0 } });
        if (url.startsWith('/api/patients')) return Promise.resolve({ data: { content: [] } });
        return Promise.resolve({ data: [] });
    });
});

afterEach(() => {
    mockIsMobile = false;
    localStorage.clear();
    console.error.mockRestore();
    console.log.mockRestore();
});

test('DOCTOR: the report form loads only the doctor\'s own patients', async () => {
    renderAs(false);
    const params = await patientListParams();
    expect(params.get('doctorId')).toBe('42');
});

test('ADMINISTRATOR: the report form loads all patients (no doctorId)', async () => {
    renderAs(true);
    const params = await patientListParams();
    expect(params.has('doctorId')).toBe(false);
    expect(params.get('size')).toBe('1000');
});

describe('new report specialty', () => {
    const specialties = [{ id: 1, name: 'Psicología' }, { id: 2, name: 'Fonoaudiología' }];

    const renderWithUser = (isAdmin, currentUser) => {
        api.get.mockImplementation((url) => {
            if (url.startsWith('/api/reports/all')) return Promise.resolve({ data: { reports: [], totalPages: 0 } });
            if (url.startsWith('/api/patients')) return Promise.resolve({ data: { content: [] } });
            if (url === '/api/specialties') return Promise.resolve({ data: specialties });
            return Promise.resolve({ data: [] });
        });
        return render(
            <AuthContext.Provider value={{ isAdmin, currentUser }}>
                <ConfirmProvider>
                    <Reports />
                </ConfirmProvider>
            </AuthContext.Provider>
        );
    };

    const newReportButton = () => screen.findByRole('button', { name: /Nuevo informe/ });

    test('therapist sees their own specialty fixed instead of a picker', async () => {
        renderWithUser(false, { id: 42, specialty: 'Fonoaudiología' });
        const button = await newReportButton();
        await waitFor(() => expect(button).toBeEnabled());
        fireEvent.click(button);

        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByDisplayValue('Fonoaudiología')).toHaveAttribute('readonly');
        expect(within(dialog).queryByText('Seleccionar especialidad')).not.toBeInTheDocument();
    });

    test('therapist without specialty cannot open the form and is told why', async () => {
        renderWithUser(false, { id: 42, specialty: null });
        expect(await newReportButton()).toBeDisabled();
        expect(screen.getByText(/Pedile a la administración que te asigne una/)).toBeInTheDocument();
    });

    test('admin picks the specialty from every option', async () => {
        renderWithUser(true, { id: 1, specialty: null });
        const button = await newReportButton();
        expect(button).toBeEnabled();
        expect(screen.queryByText(/Pedile a la administración/)).not.toBeInTheDocument();
        fireEvent.click(button);

        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('Seleccionar especialidad')).toBeInTheDocument();
        expect(within(dialog).getByRole('option', { name: 'Psicología' })).toBeInTheDocument();
    });
});

describe('mobile layout', () => {
    const ownReport = {
        id: 1,
        title: 'Informe propio',
        date: '2026-12-12T10:00:00',
        patient: { firstName: 'Valentina', lastName: 'Ortiz' },
        specialty: { name: 'Psicopedagogía' },
        doctor: { id: 42, name: 'Jurado 1' },
    };
    const otherReport = { ...ownReport, id: 2, title: 'Informe ajeno', doctor: { id: 7, name: 'Otra terapeuta' } };

    const renderMobile = (isAdmin) => {
        mockIsMobile = true;
        api.get.mockImplementation((url) => {
            if (url.startsWith('/api/reports/all')) {
                return Promise.resolve({ data: { reports: [ownReport, otherReport], totalPages: 1, totalElements: 2 } });
            }
            if (url.startsWith('/api/patients')) return Promise.resolve({ data: { content: [] } });
            return Promise.resolve({ data: [] });
        });
        return render(
            <AuthContext.Provider value={{ isAdmin, currentUser: { id: 42, specialty: 'Psicopedagogía' } }}>
                <ConfirmProvider>
                    <Reports />
                </ConfirmProvider>
            </AuthContext.Provider>
        );
    };

    const lastReportsParams = () => {
        const url = api.get.mock.calls.map(([u]) => u).filter((u) => u.startsWith('/api/reports/all')).pop();
        return new URLSearchParams(url.split('?')[1]);
    };

    test('shows one card per report instead of the table', async () => {
        renderMobile(false);
        const card = await screen.findByRole('button', { name: 'Ver detalles de Informe propio' });

        expect(screen.queryByRole('table')).not.toBeInTheDocument();
        expect(within(card).getByText('Valentina Ortiz')).toBeInTheDocument();
        expect(within(card).getByText('Psicopedagogía')).toBeInTheDocument();
        expect(within(card).getByText(/^Creado por Jurado 1 · /)).toBeInTheDocument();
        expect(within(card).getByRole('button', { name: /Abrir/ })).toBeInTheDocument();
        expect(within(card).getByRole('button', { name: /Descargar/ })).toBeInTheDocument();
    });

    test('therapist gets edit and delete only on their own reports', async () => {
        renderMobile(false);
        await screen.findByText('Informe ajeno');

        expect(screen.getByRole('button', { name: 'Más acciones para Informe propio' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Más acciones para Informe ajeno' })).not.toBeInTheDocument();
    });

    test('admin gets edit and delete on every report', async () => {
        renderMobile(true);
        await screen.findByText('Informe ajeno');

        fireEvent.click(screen.getByRole('button', { name: 'Más acciones para Informe ajeno' }));
        expect(await screen.findByRole('button', { name: /Editar/ })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Eliminar/ })).toBeInTheDocument();
    });

    test('a single sort picker sets both the field and the direction', async () => {
        renderMobile(false);
        await screen.findByText('Informe propio');

        fireEvent.change(screen.getByRole('combobox', { name: 'Ordenar informes' }), { target: { value: 'title-asc' } });

        await waitFor(() => {
            const params = lastReportsParams();
            expect(params.get('sortBy')).toBe('title');
            expect(params.get('sortDirection')).toBe('asc');
        });
    });

    test('desktop keeps the table', async () => {
        mockIsMobile = false;
        api.get.mockImplementation((url) => {
            if (url.startsWith('/api/reports/all')) return Promise.resolve({ data: { reports: [ownReport], totalPages: 1 } });
            if (url.startsWith('/api/patients')) return Promise.resolve({ data: { content: [] } });
            return Promise.resolve({ data: [] });
        });
        renderAs(false);

        expect(await screen.findByRole('table')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Más acciones/ })).not.toBeInTheDocument();
    });
});

describe('desktop behavior', () => {
    const report = (id, overrides = {}) => ({
        id,
        title: `Informe ${id}`,
        date: '2026-12-12T10:00:00',
        patient: { id: 5, firstName: 'Valentina', lastName: 'Ortiz' },
        specialty: { id: 1, name: 'Psicología' },
        doctor: { id: 42, name: 'Jurado 1' },
        ...overrides,
    });
    const own = report(1);
    const foreign = report(2, { doctor: { id: 7, name: 'Otra terapeuta' } });
    const patients = [{ id: 5, firstName: 'Valentina', lastName: 'Ortiz' }];
    const specialties = [{ id: 1, name: 'Psicología' }];
    const doctors = [{ id: 7, name: 'Otra terapeuta', email: 'otra@harmos.example.com', roles: ['DOCTOR'] }];

    let reportsPage;
    let reportsError;

    beforeEach(() => {
        mockIsMobile = false;
        reportsPage = { reports: [own, foreign], totalPages: 3, totalElements: 25, currentPage: 0 };
        reportsError = null;
        getPatients.mockResolvedValue(patients);
        getUsers.mockResolvedValue(doctors);
        api.get.mockImplementation((url) => {
            if (url.startsWith('/api/reports/all')) {
                const page = Number(new URLSearchParams(url.split('?')[1]).get('page'));
                return reportsError ? Promise.reject(reportsError) : Promise.resolve({ data: { ...reportsPage, currentPage: page } });
            }
            if (url.startsWith('/api/patients')) return Promise.resolve({ data: { content: patients } });
            if (url === '/api/specialties') return Promise.resolve({ data: specialties });
            if (/^\/api\/reports\/\d+\/file$/.test(url)) {
                return Promise.resolve({ data: { filename: 'informe.pdf', url: 'https://files/informe.pdf', download_url: 'https://files/informe.pdf?dl' } });
            }
            const detail = url.match(/^\/api\/reports\/(\d+)$/);
            if (detail) return Promise.resolve({ data: report(Number(detail[1])) });
            return Promise.resolve({ data: [] });
        });
    });

    const reportsCalls = () => api.get.mock.calls.map(([u]) => u).filter((u) => u.startsWith('/api/reports/all'));
    const lastReportsParams = () => new URLSearchParams(reportsCalls().pop().split('?')[1]);
    const pickResult = async (placeholder, text, option) => {
        fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value: text } });
        fireEvent.click(await screen.findByRole('button', { name: option }, { timeout: 2000 }));
    };
    const pickPatient = () => pickResult('Buscar por nombre de paciente...', 'Vale', 'Valentina Ortiz');
    const pickDoctor = () => pickResult('Buscar por quién lo creó...', 'Otra', 'Otra terapeuta (otra@harmos.example.com)');
    const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 700)));
    const rowOf = (title) => screen.findByRole('row', { name: new RegExp(`^${title} `) });

    test('first load asks for page 0, newest first, 10 per page', async () => {
        renderAs(false);
        await screen.findByText('Informe 1');
        const params = lastReportsParams();
        expect(params.get('page')).toBe('0');
        expect(params.get('size')).toBe('10');
        expect(params.get('sortBy')).toBe('date');
        expect(params.get('sortDirection')).toBe('desc');
    });

    test('table rows show patient, specialty, author and date', async () => {
        renderAs(false);
        const row = await rowOf('Informe 1');
        expect(screen.getByRole('columnheader', { name: 'Creado por' })).toBeInTheDocument();
        expect(within(row).getByText('Valentina Ortiz')).toBeInTheDocument();
        expect(within(row).getByText('Psicología')).toBeInTheDocument();
        expect(within(row).getByText('Jurado 1')).toBeInTheDocument();
    });

    test('therapist can edit and delete only their own rows', async () => {
        renderAs(false);
        const ownRow = await rowOf('Informe 1');
        const foreignRow = await rowOf('Informe 2');
        expect(within(ownRow).getByTitle('Editar informe')).toBeInTheDocument();
        expect(within(ownRow).getByTitle('Eliminar')).toBeInTheDocument();
        expect(within(foreignRow).queryByTitle('Editar informe')).not.toBeInTheDocument();
        expect(within(foreignRow).queryByTitle('Eliminar')).not.toBeInTheDocument();
        expect(within(foreignRow).getByTitle('Ver archivo')).toBeInTheDocument();
    });

    test('admin can edit and delete every row', async () => {
        renderAs(true);
        const foreignRow = await rowOf('Informe 2');
        expect(within(foreignRow).getByTitle('Editar informe')).toBeInTheDocument();
        expect(within(foreignRow).getByTitle('Eliminar')).toBeInTheDocument();
    });

    test('empty list shows the empty message and no footer', async () => {
        reportsPage = { reports: [], totalPages: 0, totalElements: 0 };
        renderAs(false);
        expect(await screen.findByText('No se encontraron informes')).toBeInTheDocument();
        expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
    });

    test('a failed load shows an error alert', async () => {
        reportsError = new Error('boom');
        renderAs(false);
        expect(await screen.findByText('Error al cargar los informes')).toBeInTheDocument();
    });

    test('footer counts the page and paging asks for the next page', async () => {
        renderAs(false);
        expect(await screen.findByText('Mostrando 2 de 25 informes')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Página 2' }));
        await waitFor(() => expect(lastReportsParams().get('page')).toBe('1'));
    });

    test('typing in a filter does not ask for notifications or the current user', async () => {
        render(
            <AuthContext.Provider value={{ isAdmin: true, isAuthenticated: true, currentUser: { id: 42 } }}>
                <ConfirmProvider><Reports /></ConfirmProvider>
            </AuthContext.Provider>
        );
        await screen.findByText('Informe 1');
        const search = screen.getByPlaceholderText('Buscar por título del informe...');
        for (const value of ['i', 'in', 'inf']) fireEvent.change(search, { target: { value } });
        await waitFor(() => expect(lastReportsParams().get('title')).toBe('inf'), { timeout: 2000 });

        const urls = api.get.mock.calls.map(([url]) => url);
        expect(urls.filter((url) => url.startsWith('/api/notifications') || url === '/api/users/me')).toEqual([]);
    });

    test('each filter is sent to the API', async () => {
        renderAs(true);
        await screen.findByText('Informe 1');
        await screen.findByRole('option', { name: 'Psicología' });

        await pickPatient();
        await waitFor(() => expect(lastReportsParams().get('patientId')).toBe('5'));

        fireEvent.change(screen.getByDisplayValue('Todas las especialidades'), { target: { value: '1' } });
        await waitFor(() => expect(lastReportsParams().get('specialtyId')).toBe('1'));

        await pickDoctor();
        await waitFor(() => expect(lastReportsParams().get('doctorId')).toBe('7'));

        fireEvent.change(screen.getByPlaceholderText('Buscar por título del informe...'), { target: { value: ' eval ' } });
        await waitFor(() => expect(lastReportsParams().get('title')).toBe('eval'), { timeout: 2000 });
        expect(lastReportsParams().get('page')).toBe('0');
    });

    test('a therapist only gets their own patients as suggestions', async () => {
        renderAs(false);
        await screen.findByText('Informe 1');
        await pickPatient();
        expect(getPatients.mock.calls[0][0].get('doctorId')).toBe('42');
        await waitFor(() => expect(lastReportsParams().get('patientId')).toBe('5'));
    });

    test('a 403 shows the error and the next load that works clears it', async () => {
        renderAs(false);
        await screen.findByText('Informe 1');
        reportsError = { response: { status: 403, data: { error: 'No tenés acceso a este paciente' } } };
        await pickPatient();
        expect(await screen.findByText('Error al cargar los informes')).toBeInTheDocument();

        reportsError = null;
        fireEvent.click(screen.getByRole('button', { name: 'Quitar filtro de paciente' }));
        expect(await screen.findByText('Informe 1')).toBeInTheDocument();
        expect(screen.queryByText('Error al cargar los informes')).not.toBeInTheDocument();
    });

    test('a load that works keeps the error of a failed action', async () => {
        renderAs(true);
        await screen.findByText('Informe 1');
        api.delete.mockRejectedValueOnce({ response: { status: 404 } });
        fireEvent.click(within(await rowOf('Informe 1')).getByTitle('Eliminar'));
        const before = reportsCalls().length;
        fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Eliminar' }));
        await waitFor(() => expect(reportsCalls().length).toBeGreaterThan(before));
        await settle();
        expect(screen.getByText('El informe ya no existe.')).toBeInTheDocument();
    });

    test('an admin gets every patient as a suggestion', async () => {
        renderAs(true);
        await screen.findByText('Informe 1');
        await pickPatient();
        expect(getPatients.mock.calls[0][0].has('doctorId')).toBe(false);
    });

    test.each([[false], [true]])('"Solo los míos" starts off and filters by the logged user (admin: %s)', async (isAdmin) => {
        renderAs(isAdmin);
        await screen.findByText('Informe 1');
        expect(lastReportsParams().has('doctorId')).toBe(false);
        await pickDoctor();
        await waitFor(() => expect(lastReportsParams().get('doctorId')).toBe('7'));

        fireEvent.click(screen.getByRole('button', { name: 'Solo los míos' }));
        await waitFor(() => expect(lastReportsParams().get('doctorId')).toBe('42'));
        expect(screen.getByText('Jurado 1 (vos)')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Quitar filtro de mis informes' }));
        await waitFor(() => expect(lastReportsParams().has('doctorId')).toBe(false));
    });

    test('the collapsed card counts and shows the chips', async () => {
        renderAs(true);
        await screen.findByText('Informe 1');
        await pickPatient();
        fireEvent.click(screen.getByRole('button', { name: 'Solo los míos' }));
        fireEvent.click(screen.getByRole('button', { name: 'Filtros' }));
        expect(screen.getByRole('button', { name: 'Filtros (2)' })).toBeInTheDocument();
        const summary = within(document.querySelector('.filter-card-summary'));
        expect(summary.getByText('Valentina Ortiz')).toBeInTheDocument();
        expect(summary.getByText('Jurado 1 (vos)')).toBeInTheDocument();
    });

    test.each(['Limpiar filtros', 'Solo los míos'])('"%s" drops a half-typed name', async (button) => {
        renderAs(true);
        await screen.findByText('Informe 1');
        const doctorField = () => screen.getByPlaceholderText('Buscar por quién lo creó...');
        fireEvent.change(doctorField(), { target: { value: 'Di' } });
        const patientField = screen.getByPlaceholderText('Buscar por nombre de paciente...');
        fireEvent.change(patientField, { target: { value: 'Ju' } });
        fireEvent.click(screen.getByRole('button', { name: button }));
        if (button === 'Solo los míos') {
            fireEvent.click(screen.getByRole('button', { name: 'Quitar filtro de mis informes' }));
        }
        expect(doctorField()).toHaveValue('');
        expect(patientField).toHaveValue(button === 'Limpiar filtros' ? '' : 'Ju');
    });

    test('clearing filters drops them from the request', async () => {
        renderAs(true);
        await screen.findByText('Informe 1');
        await pickPatient();
        await waitFor(() => expect(lastReportsParams().get('patientId')).toBe('5'));

        fireEvent.click(screen.getByRole('button', { name: /Limpiar/ }));
        await waitFor(() => expect(lastReportsParams().has('patientId')).toBe(false));
    });

    test('desktop uses the same single sort picker as mobile, without Id', async () => {
        renderAs(false);
        await screen.findByText('Informe 1');
        const picker = screen.getByRole('combobox', { name: 'Ordenar informes' });
        expect(Array.from(picker.options).map((option) => option.textContent)).toEqual([
            'Más recientes primero',
            'Más antiguos primero',
            'Título A-Z',
            'Título Z-A',
        ]);

        fireEvent.change(picker, { target: { value: 'title-asc' } });
        await waitFor(() => {
            expect(lastReportsParams().get('sortBy')).toBe('title');
            expect(lastReportsParams().get('sortDirection')).toBe('asc');
        });
    });

    test('details modal loads the report and opens its file', async () => {
        renderAs(false);
        fireEvent.click(within(await rowOf('Informe 1')).getByTitle('Ver detalles'));

        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('Detalles del informe')).toBeInTheDocument();
        expect(within(dialog).getByText('Informe 1')).toBeInTheDocument();
        expect(api.get).toHaveBeenCalledWith('/api/reports/1');

        fireEvent.click(within(dialog).getByRole('button', { name: /Ver archivo/ }));
        await waitFor(() => expect(api.get).toHaveBeenCalledWith('/api/reports/1/file'));
        expect(await screen.findByText('informe.pdf')).toBeInTheDocument();
    });

    test('file preview from the row fetches the report file', async () => {
        renderAs(false);
        fireEvent.click(within(await rowOf('Informe 2')).getByTitle('Ver archivo'));
        await waitFor(() => expect(api.get).toHaveBeenCalledWith('/api/reports/2/file'));
        expect(await screen.findByText('informe.pdf')).toBeInTheDocument();
    });

    test('file preview failure shows the error in the viewer', async () => {
        const base = api.get.getMockImplementation();
        api.get.mockImplementation((url) => (url === '/api/reports/2/file'
            ? Promise.reject({ response: { status: 500, data: { error: 'Archivo roto' } } })
            : base(url)));
        renderAs(false);
        fireEvent.click(within(await rowOf('Informe 2')).getByTitle('Ver archivo'));
        expect(await screen.findByText('Archivo roto')).toBeInTheDocument();
    });

    test('download clicks a link to the download url', async () => {
        const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
        renderAs(false);
        fireEvent.click(within(await rowOf('Informe 1')).getByTitle('Descargar archivo'));
        await waitFor(() => expect(click).toHaveBeenCalled());
        expect(click.mock.instances[0].href).toBe('https://files/informe.pdf?dl');
        click.mockRestore();
    });

    test('edit opens the form with the report', async () => {
        renderAs(false);
        fireEvent.click(within(await rowOf('Informe 1')).getByTitle('Editar informe'));
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByDisplayValue('Informe 1')).toBeInTheDocument();
    });

    test('delete asks first, then deletes and reloads the same page', async () => {
        api.delete.mockResolvedValue({});
        renderAs(false);
        fireEvent.click(within(await rowOf('Informe 1')).getByTitle('Eliminar'));

        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText(/¿Seguro que querés eliminar el informe "Informe 1"\?/)).toBeInTheDocument();
        const before = reportsCalls().length;
        fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar' }));

        await waitFor(() => expect(api.delete).toHaveBeenCalledWith('/api/reports/1'));
        await waitFor(() => expect(reportsCalls().length).toBeGreaterThan(before));
    });

    test.each([
        [403, 'No tenés permiso para realizar esta acción'],
        [404, 'El informe ya no existe.'],
    ])('delete failing with %s explains why', async (status, message) => {
        api.delete.mockRejectedValue({ response: { status, data: {} } });
        renderAs(false);
        fireEvent.click(within(await rowOf('Informe 1')).getByTitle('Eliminar'));
        const dialog = await screen.findByRole('dialog');
        fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar' }));
        expect(await screen.findByText(message)).toBeInTheDocument();
    });
    const goToPage2 = async () => {
        await screen.findByText('Informe 1');
        fireEvent.click(await screen.findByRole('button', { name: 'Página 2' }));
        await waitFor(() => expect(lastReportsParams().get('page')).toBe('1'));
        await screen.findByText('Informe 1');
    };

    test('delete on page 2 reloads page 2', async () => {
        api.delete.mockResolvedValue({});
        renderAs(false);
        await goToPage2();
        const before = reportsCalls().length;
        fireEvent.click(within(await rowOf('Informe 1')).getByTitle('Eliminar'));
        fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Eliminar' }));
        await waitFor(() => expect(reportsCalls().length).toBeGreaterThan(before));
        expect(lastReportsParams().get('page')).toBe('1');
    });

    test('changing a filter on page 2 goes back to page 1', async () => {
        renderAs(true);
        await screen.findByText('Informe 1');
        await goToPage2();
        await pickPatient();
        await waitFor(() => {
            expect(lastReportsParams().get('patientId')).toBe('5');
            expect(lastReportsParams().get('page')).toBe('0');
        });
    });

    test('saving an edit reloads the current page', async () => {
        api.put.mockResolvedValue({});
        renderAs(false);
        await goToPage2();
        fireEvent.click(within(await rowOf('Informe 1')).getByTitle('Editar informe'));
        const dialog = await screen.findByRole('dialog');
        fireEvent.change(within(dialog).getByDisplayValue('Informe 1'), { target: { value: 'Informe 1 corregido' } });
        const before = reportsCalls().length;
        fireEvent.click(within(dialog).getByRole('button', { name: /Guardar|Actualizar/ }));
        await waitFor(() => expect(api.put).toHaveBeenCalledWith('/api/reports/1', expect.any(FormData), expect.anything()));
        await waitFor(() => expect(reportsCalls().length).toBeGreaterThan(before));
        expect(lastReportsParams().get('page')).toBe('1');
    });

    test('creating a report goes back to page 1', async () => {
        api.post.mockResolvedValue({});
        renderAs(true);
        await screen.findByText('Informe 1');
        await goToPage2();
        fireEvent.click(screen.getByRole('button', { name: /Nuevo informe/ }));
        const dialog = await screen.findByRole('dialog');
        fireEvent.change(within(dialog).getByPlaceholderText('Título del informe'), { target: { value: 'Informe nuevo' } });
        fireEvent.change(within(dialog).getByLabelText('Paciente'), { target: { value: '5' } });
        fireEvent.change(within(dialog).getByLabelText('Especialidad'), { target: { value: '1' } });
        const file = new File(['%PDF-1.4'], 'informe.pdf', { type: 'application/pdf' });
        fireEvent.change(dialog.querySelector('input[type="file"]'), { target: { files: [file] } });
        const before = reportsCalls().length;
        fireEvent.click(within(dialog).getByRole('button', { name: /Guardar|Crear/ }));
        await waitFor(() => expect(api.post).toHaveBeenCalledWith('/api/reports', expect.any(FormData), expect.anything()));
        await waitFor(() => expect(reportsCalls().length).toBeGreaterThan(before));
        expect(lastReportsParams().get('page')).toBe('0');
    });

    test('opening the screen asks for the list and each set of options once', async () => {
        renderAs(true);
        await screen.findByText('Informe 1');
        await settle();
        const urls = api.get.mock.calls.map(([url]) => url.split('?')[0]).sort();
        expect(urls).toEqual(['/api/patients', '/api/reports/all', '/api/specialties']);
    });

    test('changing a filter on page 2 makes a single request, for page 1', async () => {
        renderAs(true);
        await screen.findByText('Informe 1');
        await goToPage2();
        await settle();
        api.get.mockClear();
        await pickPatient();
        await settle();
        expect(api.get).toHaveBeenCalledTimes(1);
        expect(lastReportsParams().get('patientId')).toBe('5');
        expect(lastReportsParams().get('page')).toBe('0');
    });

    test('typing in the title asks for the list once, when the typing stops', async () => {
        renderAs(true);
        await screen.findByText('Informe 1');
        await settle();
        api.get.mockClear();
        const search = screen.getByPlaceholderText('Buscar por título del informe...');
        for (const value of ['e', 'ev', 'eva']) fireEvent.change(search, { target: { value } });
        await settle();
        expect(api.get).toHaveBeenCalledTimes(1);
        expect(lastReportsParams().get('title')).toBe('eva');
    });

    test('changing the order on page 2 makes a single request, for page 1', async () => {
        renderAs(false);
        await goToPage2();
        await settle();
        api.get.mockClear();
        fireEvent.change(screen.getByRole('combobox', { name: 'Ordenar informes' }), { target: { value: 'title-desc' } });
        await settle();
        expect(api.get).toHaveBeenCalledTimes(1);
        expect(lastReportsParams().get('sortBy')).toBe('title');
        expect(lastReportsParams().get('page')).toBe('0');
    });

    test('a late response of an earlier filter does not replace the latest one', async () => {
        renderAs(true);
        await screen.findByText('Informe 1');
        await settle();
        const base = api.get.getMockImplementation();
        let answerEarlier;
        api.get.mockImplementation((url) => {
            if (!url.startsWith('/api/reports/all')) return base(url);
            if (!url.includes('patientId')) return Promise.resolve({ data: { reports: [report(3)], totalPages: 1, currentPage: 0 } });
            return new Promise((resolve) => { answerEarlier = resolve; });
        });
        await pickPatient();
        await waitFor(() => expect(answerEarlier).toBeDefined());
        fireEvent.click(screen.getByRole('button', { name: 'Quitar filtro de paciente' }));
        await screen.findByText('Informe 3');
        await settle();
        await act(async () => answerEarlier({ data: { reports: [report(4)], totalPages: 1, currentPage: 0 } }));
        expect(screen.getByText('Informe 3')).toBeInTheDocument();
        expect(screen.queryByText('Informe 4')).not.toBeInTheDocument();
    });

    test('deleting the only report of the last page goes to the previous one', async () => {
        const base = api.get.getMockImplementation();
        let deleted = false;
        api.delete.mockImplementation(() => { deleted = true; return Promise.resolve({}); });
        api.get.mockImplementation((url) => {
            if (!url.startsWith('/api/reports/all')) return base(url);
            const page = Number(new URLSearchParams(url.split('?')[1]).get('page'));
            if (page === 2 && deleted) return Promise.resolve({ data: { reports: [], totalPages: 0, totalElements: 0, currentPage: 2 } });
            return Promise.resolve({ data: { reports: [report(page + 10)], totalPages: deleted ? 2 : 3, totalElements: deleted ? 20 : 21, currentPage: page } });
        });
        renderAs(false);
        await screen.findByText('Informe 10');
        await settle();
        fireEvent.click(screen.getByRole('button', { name: 'Página 3' }));
        fireEvent.click(within(await rowOf('Informe 12')).getByTitle('Eliminar'));
        fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Eliminar' }));

        expect(await screen.findByText('Informe 11')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Página 2' })).toHaveAttribute('aria-current', 'page');
        expect(screen.queryByText('No se encontraron informes')).not.toBeInTheDocument();
    });

    test('a report without a patient shows N/A in the table and in the details', async () => {
        const orphan = report(1, { patient: null });
        reportsPage = { ...reportsPage, reports: [orphan] };
        const base = api.get.getMockImplementation();
        api.get.mockImplementation((url) => (url === '/api/reports/1' ? Promise.resolve({ data: orphan }) : base(url)));
        renderAs(false);
        const row = await rowOf('Informe 1');
        expect(within(row).getByText('N/A')).toBeInTheDocument();
        fireEvent.click(within(row).getByTitle('Ver detalles'));
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('N/A')).toBeInTheDocument();
        expect(within(dialog).getByText('Creado por:')).toBeInTheDocument();
        expect(screen.queryByText(/undefined/)).not.toBeInTheDocument();
    });

    const withFileResponse = (response) => {
        const base = api.get.getMockImplementation();
        api.get.mockImplementation((url) => (url === '/api/reports/1/file' ? response() : base(url)));
    };

    test('download without a download url says so', async () => {
        withFileResponse(() => Promise.resolve({ data: { filename: 'informe.pdf', url: 'https://files/informe.pdf' } }));
        renderAs(false);
        fireEvent.click(within(await rowOf('Informe 1')).getByTitle('Descargar archivo'));
        expect(await screen.findByText('URL de descarga no disponible')).toBeInTheDocument();
    });

    test('a failed download shows the API error', async () => {
        withFileResponse(() => Promise.reject({ response: { status: 500, data: { error: 'Cloudinary caído' } } }));
        renderAs(false);
        fireEvent.click(within(await rowOf('Informe 1')).getByTitle('Descargar archivo'));
        expect(await screen.findByText('Cloudinary caído')).toBeInTheDocument();
    });

    test('a failed detail load shows an error', async () => {
        const base = api.get.getMockImplementation();
        api.get.mockImplementation((url) => (url === '/api/reports/1' ? Promise.reject(new Error('boom')) : base(url)));
        renderAs(false);
        fireEvent.click(within(await rowOf('Informe 1')).getByTitle('Ver detalles'));
        expect(await screen.findByText('Error al cargar el informe')).toBeInTheDocument();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    test('the viewer download button downloads the open report', async () => {
        const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
        renderAs(false);
        fireEvent.click(within(await rowOf('Informe 2')).getByTitle('Ver archivo'));
        await screen.findByText('informe.pdf');
        const calls = api.get.mock.calls.filter(([u]) => u === '/api/reports/2/file').length;
        fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Descargar$/ }));
        await waitFor(() => expect(click).toHaveBeenCalled());
        expect(api.get.mock.calls.filter(([u]) => u === '/api/reports/2/file').length).toBe(calls + 1);
        click.mockRestore();
    });

    test('closing the file viewer hides it and the next file opens clean', async () => {
        renderAs(false);
        fireEvent.click(within(await rowOf('Informe 1')).getByTitle('Ver archivo'));
        await screen.findByText('informe.pdf');
        fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cerrar' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

        fireEvent.click(within(await rowOf('Informe 2')).getByTitle('Ver archivo'));
        await waitFor(() => expect(api.get).toHaveBeenCalledWith('/api/reports/2/file'));
        expect(await screen.findByText('informe.pdf')).toBeInTheDocument();
    });
});
