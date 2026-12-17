import React from 'react';
import { act, render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import Patients from './Patients';
import { AuthContext } from '../../context/AuthContext';
import { ConfirmProvider } from '../../context/ConfirmContext';
import api, { getUsers } from '../../api/api';

// Mock the API module so axios (ESM) is never loaded by Jest.
jest.mock('../../api/api', () => ({
    __esModule: true,
    default: {
        get: jest.fn(),
        post: jest.fn(),
        put: jest.fn(),
        delete: jest.fn(),
    },
    getUsers: jest.fn(),
    getPatients: jest.fn(),
}));

let mockIsMobile = false;
let mockShowCards = null; // null: same as mockIsMobile
jest.mock('../../hooks/useMobileDetection', () => ({
    useMobileDetection: () => mockIsMobile,
    useCardLayout: () => (mockShowCards ?? mockIsMobile),
}));

const PERMISSION_MSG = 'No tenés permiso para realizar esta acción';

const patient = { id: 1, firstName: 'Ana', lastName: 'García', phone: '1234567', status: 'ACTIVE' };
const patientDetails = { ...patient, doctors: [{ id: 10, name: 'Dra. Pérez', specialty: 'Fonoaudiología' }] };
const otherDoctor = { id: 20, name: 'Dr. López', specialty: 'Psicología' };

// 403 from Spring Security's default handler: no usable body.
const forbidden = () => Promise.reject({ response: { status: 403, data: '' } });

const mockGet = (url) => {
    if (url === '/api/patients/statuses') return Promise.resolve({ data: ['ACTIVE', 'INACTIVE'] });
    if (url === '/api/specialties') return Promise.resolve({ data: [] });
    if (url.startsWith('/api/patients?')) return Promise.resolve({ data: { content: [patient], totalPages: 1 } });
    if (url === `/api/patients/${patient.id}`) return Promise.resolve({ data: patientDetails });
    if (url.startsWith('/api/users')) return Promise.resolve({ data: { content: [patientDetails.doctors[0], otherDoctor] } });
    if (url.startsWith('/api/reports/all')) return Promise.resolve({ data: { reports: [] } });
    return Promise.resolve({ data: {} });
};

const renderAs = async ({ isAdmin, currentUser = { id: 99, name: 'Sofía Bianchi' } }) => {
    render(
        <AuthContext.Provider value={{ isAdmin, isAuthenticated: true, currentUser }}>
            <ConfirmProvider>
                <Patients />
            </ConfirmProvider>
        </AuthContext.Provider>
    );
    // Wait for the list to load.
    await screen.findByText('Ana García');
};

beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
    api.get.mockImplementation(mockGet);
});

afterEach(() => {
    mockIsMobile = false;
    console.log.mockRestore();
    console.error.mockRestore();
});

describe('Patients – DOCTOR (non-admin)', () => {
    test('lists patients but shows no create, edit or delete controls', async () => {
        await renderAs({ isAdmin: false });

        expect(screen.getByText('Ana García')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Ver paciente' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /nuevo paciente/i })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Editar paciente' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Eliminar paciente' })).not.toBeInTheDocument();
    });

    test('can view patient details but has no assign-doctor control', async () => {
        await renderAs({ isAdmin: false });

        fireEvent.click(screen.getByRole('button', { name: 'Ver paciente' }));

        const dialog = await screen.findByRole('dialog');
        expect(await within(dialog).findByText('Dra. Pérez')).toBeInTheDocument();
        expect(within(dialog).queryByRole('button', { name: /agregar terapeuta/i })).not.toBeInTheDocument();
    });

    test('unassigned patient: reports 403 shows a "not assigned" message, details still visible', async () => {
        // Real backend body for this case: only `error`, no `reports`/`totalElements`.
        api.get.mockImplementation((url) =>
            url.startsWith('/api/reports/all')
                ? Promise.reject({ response: { status: 403, data: { error: 'No tenés acceso a este paciente' } } })
                : mockGet(url)
        );
        await renderAs({ isAdmin: false });

        fireEvent.click(screen.getByRole('button', { name: 'Ver paciente' }));
        const dialog = await screen.findByRole('dialog');

        expect(await within(dialog).findByText(/no estás asignado a este paciente/i)).toBeInTheDocument();
        expect(within(dialog).getByText('Dra. Pérez')).toBeInTheDocument();
        expect(within(dialog).queryByText(/0 informes/)).not.toBeInTheDocument();
        expect(within(dialog).queryByText('Error al cargar los informes del paciente')).not.toBeInTheDocument();
    });

    test('never calls admin-only patient endpoints', async () => {
        await renderAs({ isAdmin: false });
        fireEvent.click(screen.getByRole('button', { name: 'Ver paciente' }));
        await screen.findByRole('dialog');

        expect(api.post).not.toHaveBeenCalled();
        expect(api.put).not.toHaveBeenCalled();
        expect(api.delete).not.toHaveBeenCalled();
    });
});

describe('Patients – ADMINISTRATOR', () => {
    test('shows create, edit, delete and assign-doctor controls', async () => {
        await renderAs({ isAdmin: true });

        expect(screen.getByRole('button', { name: /nuevo paciente/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Editar paciente' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Eliminar paciente' })).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Ver paciente' }));
        const dialog = await screen.findByRole('dialog');
        expect(await within(dialog).findByRole('button', { name: /agregar terapeuta/i })).toBeInTheDocument();
    });

    test('delete succeeds as before', async () => {
        api.delete.mockResolvedValue({});
        await renderAs({ isAdmin: true });

        fireEvent.click(screen.getByRole('button', { name: 'Eliminar paciente' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }));

        await waitFor(() => expect(api.delete).toHaveBeenCalledWith('/api/patients/1'));
        expect(screen.queryByText(PERMISSION_MSG)).not.toBeInTheDocument();
    });
});

describe('Patients – 403 fallback', () => {
    test('delete 403 shows a permission message and keeps the list visible', async () => {
        api.delete.mockImplementation(forbidden);
        await renderAs({ isAdmin: true });

        fireEvent.click(screen.getByRole('button', { name: 'Eliminar paciente' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }));

        expect(await screen.findByText(PERMISSION_MSG)).toBeInTheDocument();
        expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    test('create 403 shows a permission message in the form', async () => {
        api.post.mockImplementation(forbidden);
        await renderAs({ isAdmin: true });

        fireEvent.click(screen.getByRole('button', { name: /nuevo paciente/i }));
        const dialog = await screen.findByRole('dialog');
        fireEvent.change(within(dialog).getByPlaceholderText('Nombre del paciente'), { target: { value: 'Juan' } });
        fireEvent.change(within(dialog).getByPlaceholderText('Apellido del paciente'), { target: { value: 'Pérez' } });
        fireEvent.change(within(dialog).getByPlaceholderText('Número de teléfono'), { target: { value: '1234567' } });
        fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));

        expect(await within(dialog).findByText(PERMISSION_MSG)).toBeInTheDocument();
    });

    test('edit 403 shows a permission message in the form', async () => {
        api.put.mockImplementation(forbidden);
        await renderAs({ isAdmin: true });

        fireEvent.click(screen.getByRole('button', { name: 'Editar paciente' }));
        const dialog = await screen.findByRole('dialog');
        await within(dialog).findByDisplayValue('Ana');
        fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));

        expect(await within(dialog).findByText(PERMISSION_MSG)).toBeInTheDocument();
    });

    test('unassign 403 (after a successful PUT) shows a permission message', async () => {
        api.put.mockResolvedValue({});
        api.delete.mockImplementation(forbidden);
        await renderAs({ isAdmin: true });

        fireEvent.click(screen.getByRole('button', { name: 'Editar paciente' }));
        const dialog = await screen.findByRole('dialog');
        fireEvent.click(await within(dialog).findByRole('button', { name: 'Quitar a Dra. Pérez' }));
        fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));

        await waitFor(() => expect(api.delete).toHaveBeenCalledWith('/api/patients/1/doctors/10'));
        expect(await within(dialog).findByText(/No tenés permiso para realizar esta acción/)).toBeInTheDocument();
        expect(within(dialog).getByText(/Los datos del paciente se guardaron/)).toBeInTheDocument();
    });

    test('assign 403 shows a permission message in the assign dialog', async () => {
        api.post.mockImplementation(forbidden);
        await renderAs({ isAdmin: true });

        fireEvent.click(screen.getByRole('button', { name: 'Ver paciente' }));
        fireEvent.click(await screen.findByRole('button', { name: /agregar terapeutas$/i }));

        await screen.findByText('Agregar terapeutas', { selector: '.modal-title' });
        const assignDialog = screen
            .getAllByRole('dialog')
            .find(d => within(d).queryByText('Agregar terapeutas', { selector: '.modal-title' }));
        fireEvent.click(await within(assignDialog).findByText('Dr. López'));
        fireEvent.click(within(assignDialog).getByRole('button', { name: 'Agregar (1)' }));

        await waitFor(() => expect(api.post).toHaveBeenCalledWith('/api/patients/1/doctors/20'));
        expect(await within(assignDialog).findByText(PERMISSION_MSG)).toBeInTheDocument();
        // The page is not replaced by a generic error.
        expect(screen.queryByText('Error al agregar terapeutas al paciente')).not.toBeInTheDocument();
    });
});

describe('Patients – my patients shortcut', () => {
    const patientListCalls = () => api.get.mock.calls.map(([url]) => url).filter((url) => url.startsWith('/api/patients?'));
    const lastListParams = () => new URLSearchParams(patientListCalls().at(-1).split('?')[1]);

    test('a therapist starts filtered by their own patients', async () => {
        await renderAs({ isAdmin: false });

        expect(lastListParams().get('doctorId')).toBe('99');
        expect(screen.getByText('Sofía Bianchi (vos)')).toBeInTheDocument();
        expect(screen.queryByPlaceholderText('Buscar por nombre de terapeuta...')).not.toBeInTheDocument();
    });

    test('an admin starts with every patient and can turn on "Solo los míos"', async () => {
        await renderAs({ isAdmin: true });

        expect(lastListParams().has('doctorId')).toBe(false);
        expect(screen.queryByText('Sofía Bianchi (vos)')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Solo los míos' }));
        await waitFor(() => expect(lastListParams().get('doctorId')).toBe('99'));
    });

    test('removing the chip lists everyone and "Solo los míos" brings it back', async () => {
        await renderAs({ isAdmin: false });

        fireEvent.click(screen.getByRole('button', { name: 'Quitar filtro de mis pacientes' }));
        await waitFor(() => expect(lastListParams().has('doctorId')).toBe(false));
        expect(screen.getByPlaceholderText('Buscar por nombre de terapeuta...')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Solo los míos' }));
        await waitFor(() => expect(lastListParams().get('doctorId')).toBe('99'));
        expect(screen.getByText('Sofía Bianchi (vos)')).toBeInTheDocument();
    });

    const pickTherapist = async () => {
        getUsers.mockResolvedValue([{ ...otherDoctor, email: 'lopez@harmos.example.com', roles: ['DOCTOR'] }]);
        fireEvent.change(screen.getByPlaceholderText('Buscar por nombre de terapeuta...'), { target: { value: 'López' } });
        fireEvent.click(await screen.findByRole('button', { name: 'Dr. López (lopez@harmos.example.com)' }, { timeout: 2000 }));
    };

    test('a therapist filters the list by id once picked, not while typing', async () => {
        await renderAs({ isAdmin: true });
        const before = patientListCalls().length;
        getUsers.mockResolvedValue([]);
        fireEvent.change(screen.getByPlaceholderText('Buscar por nombre de terapeuta...'), { target: { value: 'Ló' } });
        await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
        expect(patientListCalls()).toHaveLength(before);

        await pickTherapist();
        await waitFor(() => expect(lastListParams().get('doctorId')).toBe('20'));
        expect(lastListParams().has('doctor')).toBe(false);
        expect(screen.getByText('Dr. López')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Quitar filtro de terapeuta' }));
        await waitFor(() => expect(lastListParams().has('doctorId')).toBe(false));
    });

    test('picking yourself by name marks the chip as yours', async () => {
        await renderAs({ isAdmin: true });
        getUsers.mockResolvedValue([{ id: 99, name: 'Sofía Bianchi', email: 'sofia@harmos.example.com', roles: ['DOCTOR'] }]);
        fireEvent.change(screen.getByPlaceholderText('Buscar por nombre de terapeuta...'), { target: { value: 'Sofía' } });
        fireEvent.click(await screen.findByRole('button', { name: 'Sofía Bianchi (sofia@harmos.example.com)' }, { timeout: 2000 }));

        expect(await screen.findByText('Sofía Bianchi (vos)')).toBeInTheDocument();
    });

    test('"Solo los míos" replaces the picked therapist', async () => {
        await renderAs({ isAdmin: true });
        await pickTherapist();
        fireEvent.click(screen.getByRole('button', { name: 'Solo los míos' }));
        await waitFor(() => expect(lastListParams().get('doctorId')).toBe('99'));
        expect(screen.queryByText('Dr. López')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Quitar filtro de mis pacientes' }));
        await waitFor(() => expect(lastListParams().has('doctorId')).toBe(false));
    });

    test('the collapsed card counts and shows the picked therapist', async () => {
        await renderAs({ isAdmin: true });
        await pickTherapist();
        fireEvent.click(screen.getByRole('button', { name: 'Filtros' }));
        expect(screen.getByRole('button', { name: 'Filtros (1)' })).toBeInTheDocument();
        expect(within(document.querySelector('.filter-card-summary')).getByText('Dr. López')).toBeInTheDocument();
    });

    test.each(['Limpiar filtros', 'Solo los míos'])('"%s" drops a half-typed name', async (button) => {
        await renderAs({ isAdmin: true });
        const doctorField = () => screen.getByPlaceholderText('Buscar por nombre de terapeuta...');
        fireEvent.change(doctorField(), { target: { value: 'Di' } });
        fireEvent.click(screen.getByRole('button', { name: button }));
        if (button === 'Solo los míos') {
            fireEvent.click(screen.getByRole('button', { name: 'Quitar filtro de mis pacientes' }));
        }
        expect(doctorField()).toHaveValue('');
    });

    test('"Limpiar filtros" also removes the shortcut', async () => {
        await renderAs({ isAdmin: false });

        fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));

        await waitFor(() => expect(lastListParams().has('doctorId')).toBe(false));
        expect(screen.getByRole('button', { name: 'Solo los míos' })).toBeInTheDocument();
    });

    test('changing a filter goes back to the first page', async () => {
        await renderAs({ isAdmin: false });

        fireEvent.change(screen.getByDisplayValue('Todos los estados'), { target: { value: 'ACTIVE' } });

        await waitFor(() => expect(lastListParams().get('status')).toBe('ACTIVE'));
        expect(lastListParams().get('page')).toBe('0');
    });

    test('without a loaded user there is no shortcut and no doctorId', async () => {
        await renderAs({ isAdmin: false, currentUser: null });

        expect(lastListParams().has('doctorId')).toBe(false);
        expect(screen.queryByRole('button', { name: 'Solo los míos' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Quitar filtro de mis pacientes' })).not.toBeInTheDocument();
    });
});

describe('Patients – tablet layout', () => {
    beforeEach(() => {
        mockIsMobile = false;
        mockShowCards = true;
    });
    afterEach(() => {
        mockShowCards = null;
    });

    test('shows cards instead of the table, with filters open', async () => {
        await renderAs({ isAdmin: false });

        expect(screen.queryByRole('table')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Ver paciente Ana García' })).toBeInTheDocument();
        expect(screen.getByPlaceholderText(/Buscar/i)).toBeVisible();
    });
});

describe('Patients – mobile layout', () => {
    beforeEach(() => {
        mockIsMobile = true;
    });

    test('shows a card with a callable phone instead of the table', async () => {
        await renderAs({ isAdmin: false });

        expect(screen.queryByRole('table')).not.toBeInTheDocument();
        const card = screen.getByRole('button', { name: 'Ver paciente Ana García' });
        expect(within(card).getByRole('link', { name: '1234567' })).toHaveAttribute('href', 'tel:1234567');
        expect(within(card).getByText('Activo')).toBeInTheDocument();
    });

    test('therapist only gets the view button', async () => {
        await renderAs({ isAdmin: false });

        expect(screen.getByRole('button', { name: /^Ver paciente$/ })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Más acciones/ })).not.toBeInTheDocument();
    });

    test('admin finds edit and delete in the more-actions menu', async () => {
        await renderAs({ isAdmin: true });

        fireEvent.click(screen.getByRole('button', { name: 'Más acciones para Ana García' }));
        expect(await screen.findByRole('button', { name: /Editar/ })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Eliminar/ })).toBeInTheDocument();
    });

    test('tapping the card opens the patient details', async () => {
        await renderAs({ isAdmin: false });

        fireEvent.click(screen.getByRole('button', { name: 'Ver paciente Ana García' }));

        const dialog = await screen.findByRole('dialog');
        expect(await within(dialog).findByText('Dra. Pérez')).toBeInTheDocument();
    });
});

describe('Patients – list and filters', () => {
    const patientCalls = () => api.get.mock.calls.map(([u]) => u).filter((u) => u.startsWith('/api/patients?'));
    const lastParams = () => new URLSearchParams(patientCalls().pop().split('?')[1]);

    beforeEach(() => {
        api.get.mockImplementation((url) => {
            if (url === '/api/specialties') return Promise.resolve({ data: [{ id: 3, name: 'Psicología' }] });
            if (url.startsWith('/api/patients?')) return Promise.resolve({ data: { content: [patient], totalPages: 3 } });
            return mockGet(url);
        });
    });

    test('first load asks for page 0, 10 per page, sorted', async () => {
        await renderAs({ isAdmin: true });
        const params = lastParams();
        expect(params.get('page')).toBe('0');
        expect(params.get('size')).toBe('10');
        expect(params.getAll('sort').length + params.getAll('sortBy').length).toBeGreaterThan(0);
        expect(screen.getByText('1234567')).toBeInTheDocument();
        expect(screen.getByText('Activo', { selector: 'span' })).toBeInTheDocument();
    });

    test('name, status and specialty filters are sent and reset the page', async () => {
        await renderAs({ isAdmin: true });
        fireEvent.click(screen.getByRole('button', { name: 'Página 2' }));
        await waitFor(() => expect(lastParams().get('page')).toBe('1'));

        fireEvent.change(screen.getByPlaceholderText('Buscar paciente por nombre...'), { target: { value: 'Ana' } });
        await waitFor(() => expect(lastParams().get('name')).toBe('Ana'));
        expect(lastParams().get('page')).toBe('0');

        fireEvent.change(screen.getByDisplayValue('Todos los estados'), { target: { value: 'INACTIVE' } });
        await waitFor(() => expect(lastParams().get('status')).toBe('INACTIVE'));

        await screen.findByRole('option', { name: 'Psicología' });
        fireEvent.change(screen.getByDisplayValue('Todas las especialidades'), { target: { value: 'Psicología' } });
        await waitFor(() => expect(lastParams().get('specialty')).toBe('Psicología'));
    });

    test('patients are sorted by last name A-Z by default', async () => {
        await renderAs({ isAdmin: true });
        expect(lastParams().getAll('sort')).toEqual(['lastName,asc', 'firstName,asc']);
        expect(screen.getByRole('combobox', { name: 'Ordenar pacientes' })).toHaveValue('asc');
    });

    test('choosing Z-A sorts by last name descending and goes back to page 1', async () => {
        await renderAs({ isAdmin: true });
        fireEvent.click(screen.getByRole('button', { name: 'Página 2' }));
        await waitFor(() => expect(lastParams().get('page')).toBe('1'));

        fireEvent.change(screen.getByRole('combobox', { name: 'Ordenar pacientes' }), { target: { value: 'desc' } });
        await waitFor(() => expect(lastParams().getAll('sort')).toEqual(['lastName,desc', 'firstName,desc']));
        expect(lastParams().get('page')).toBe('0');
    });

    test('searching by last name first shows what the API finds', async () => {
        await renderAs({ isAdmin: true });
        fireEvent.change(screen.getByPlaceholderText('Buscar paciente por nombre...'), { target: { value: 'García Ana' } });
        await waitFor(() => expect(lastParams().get('name')).toBe('García Ana'));
        await act(() => new Promise((resolve) => setTimeout(resolve, 400)));
        expect(screen.getByText('Ana García')).toBeInTheDocument();
        expect(screen.queryByText('No se encontraron pacientes con ese nombre')).not.toBeInTheDocument();
    });

    test('a late response of an earlier search does not replace the latest one', async () => {
        await renderAs({ isAdmin: true });
        let answerEarlier;
        api.get.mockImplementation((url) => {
            if (!url.startsWith('/api/patients?')) return mockGet(url);
            const name = new URLSearchParams(url.split('?')[1]).get('name');
            if (name === 'B') return new Promise((resolve) => { answerEarlier = resolve; });
            return Promise.resolve({ data: { content: [{ ...patient, firstName: 'Bruno' }], totalPages: 1 } });
        });
        const search = screen.getByPlaceholderText('Buscar paciente por nombre...');
        fireEvent.change(search, { target: { value: 'B' } });
        await waitFor(() => expect(answerEarlier).toBeDefined());
        fireEvent.change(search, { target: { value: 'Br' } });
        expect(await screen.findByText('Bruno García')).toBeInTheDocument();
        await act(async () => answerEarlier({ data: { content: [{ ...patient, firstName: 'Beatriz' }], totalPages: 1 } }));
        expect(screen.getByText('Bruno García')).toBeInTheDocument();
        expect(screen.queryByText('Beatriz García')).not.toBeInTheDocument();
    });

    test('typing a name asks for the list once, when the typing stops', async () => {
        await renderAs({ isAdmin: true });
        fireEvent.click(screen.getByRole('button', { name: 'Página 2' }));
        await waitFor(() => expect(lastParams().get('page')).toBe('1'));
        api.get.mockClear();
        const search = screen.getByPlaceholderText('Buscar paciente por nombre...');
        for (const value of ['A', 'An', 'Ana']) fireEvent.change(search, { target: { value } });
        await waitFor(() => expect(lastParams().get('name')).toBe('Ana'));
        await act(() => new Promise((resolve) => setTimeout(resolve, 400)));

        expect(api.get).toHaveBeenCalledTimes(1);
        expect(lastParams().get('page')).toBe('0');
    });

    test('opening the screen asks for the list, the statuses and the specialties once each', async () => {
        await renderAs({ isAdmin: true });
        await act(() => new Promise((resolve) => setTimeout(resolve, 400)));
        const urls = api.get.mock.calls.map(([url]) => url.split('?')[0]).sort();
        expect(urls).toEqual(['/api/patients', '/api/patients/statuses', '/api/specialties']);
    });

    test('deleting the only patient of the last page goes to the previous one', async () => {
        let deleted = false;
        api.delete.mockImplementation(() => { deleted = true; return Promise.resolve({}); });
        api.get.mockImplementation((url) => {
            if (!url.startsWith('/api/patients?')) return mockGet(url);
            const page = Number(new URLSearchParams(url.split('?')[1]).get('page'));
            const lastPage = { content: deleted ? [] : [{ ...patient, id: 11, firstName: 'Zoe' }], totalPages: deleted ? 1 : 2 };
            return Promise.resolve({ data: page === 0 ? { content: [patient], totalPages: lastPage.totalPages } : lastPage });
        });
        await renderAs({ isAdmin: true });
        fireEvent.click(screen.getByRole('button', { name: 'Página 2' }));
        await screen.findByText('Zoe García');
        fireEvent.click(screen.getByRole('button', { name: 'Eliminar paciente' }));
        fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Eliminar' }));

        expect(await screen.findByText('Ana García')).toBeInTheDocument();
        expect(screen.queryByText('No se encontraron pacientes con ese nombre')).not.toBeInTheDocument();
    });

    test('"Limpiar filtros" goes back to the first page', async () => {
        await renderAs({ isAdmin: true });
        fireEvent.click(screen.getByRole('button', { name: 'Página 2' }));
        await waitFor(() => expect(lastParams().get('page')).toBe('1'));
        fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
        await waitFor(() => expect(lastParams().get('page')).toBe('0'));
    });

    test('status options use the Spanish labels', async () => {
        await renderAs({ isAdmin: true });
        expect(await screen.findByRole('option', { name: 'Inactivo' })).toHaveValue('INACTIVE');
    });

    test('an empty page shows the empty message', async () => {
        api.get.mockImplementation((url) => (url.startsWith('/api/patients?')
            ? Promise.resolve({ data: { content: [], totalPages: 0 } })
            : mockGet(url)));
        render(
            <AuthContext.Provider value={{ isAdmin: true, currentUser: { id: 1 } }}>
                <ConfirmProvider><Patients /></ConfirmProvider>
            </AuthContext.Provider>
        );
        expect(await screen.findByText('No se encontraron pacientes con ese nombre')).toBeInTheDocument();
    });

    test('a failed first load keeps the filters and "Reintentar" loads the list and the options', async () => {
        const working = api.get.getMockImplementation();
        api.get.mockRejectedValue(new Error('boom'));
        render(
            <AuthContext.Provider value={{ isAdmin: true, currentUser: { id: 1 } }}>
                <ConfirmProvider><Patients /></ConfirmProvider>
            </AuthContext.Provider>
        );
        expect(await screen.findByText('Error al cargar los pacientes')).toBeInTheDocument();
        expect(screen.queryByRole('table')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Nuevo paciente' })).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
        expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeEnabled();

        api.get.mockImplementation(working);
        fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
        expect(await screen.findByText('Ana García')).toBeInTheDocument();
        expect(screen.queryByText('Error al cargar los pacientes')).not.toBeInTheDocument();
        expect(await screen.findByRole('option', { name: 'Psicología' })).toBeInTheDocument();
    });

    test('a search that fails keeps the filters, and the next one that works clears the error', async () => {
        await renderAs({ isAdmin: true });
        const working = api.get.getMockImplementation();
        api.get.mockImplementation((url) => (url.includes('name=Bru') ? Promise.reject(new Error('boom')) : working(url)));
        const search = screen.getByPlaceholderText('Buscar paciente por nombre...');
        fireEvent.change(search, { target: { value: 'Bru' } });
        expect(await screen.findByText('Error al cargar los pacientes')).toBeInTheDocument();
        expect(search).toHaveValue('Bru');
        expect(screen.queryByRole('navigation', { name: 'Paginado' })).not.toBeInTheDocument();

        fireEvent.change(search, { target: { value: 'Ana' } });
        expect(await screen.findByText('Ana García')).toBeInTheDocument();
        expect(screen.queryByText('Error al cargar los pacientes')).not.toBeInTheDocument();
    });

    test('delete reloads the list', async () => {
        api.delete.mockResolvedValue({});
        await renderAs({ isAdmin: true });
        const before = patientCalls().length;
        fireEvent.click(screen.getByRole('button', { name: 'Eliminar paciente' }));
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('¿Seguro que querés eliminar a Ana García?')).toBeInTheDocument();
        expect(within(dialog).getByRole('alert')).toHaveTextContent(
            'También se eliminan sus horarios y sus informes. Esta acción no se puede deshacer.'
        );
        fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar' }));
        await waitFor(() => expect(patientCalls().length).toBeGreaterThan(before));
    });

    test('a failed delete shows the error and keeps the list', async () => {
        api.delete.mockRejectedValue({ response: { status: 500, data: {} } });
        await renderAs({ isAdmin: true });
        fireEvent.click(screen.getByRole('button', { name: 'Eliminar paciente' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }));
        expect(await screen.findByText('Error al eliminar el paciente')).toBeInTheDocument();
        expect(screen.getByText('Ana García')).toBeInTheDocument();
    });
});

describe('Patients – edit and create', () => {
    test('edit loads the patient before opening the form', async () => {
        await renderAs({ isAdmin: true });
        fireEvent.click(screen.getByRole('button', { name: 'Editar paciente' }));
        const dialog = await screen.findByRole('dialog');
        expect(api.get).toHaveBeenCalledWith('/api/patients/1');
        expect(await within(dialog).findByDisplayValue('García')).toBeInTheDocument();
        expect(within(dialog).getByText('Dra. Pérez')).toBeInTheDocument();
    });

    test('edit that cannot load the patient shows the error and keeps the list', async () => {
        api.get.mockImplementation((url) => (url === '/api/patients/1' ? Promise.reject(new Error('boom')) : mockGet(url)));
        await renderAs({ isAdmin: true });
        fireEvent.click(screen.getByRole('button', { name: 'Editar paciente' }));
        expect(await screen.findByText('Error al cargar los datos del paciente para editar')).toBeInTheDocument();
        expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    test('creating a patient reloads the list', async () => {
        api.post.mockResolvedValue({ data: { id: 2 } });
        await renderAs({ isAdmin: true });
        const before = api.get.mock.calls.filter(([u]) => u.startsWith('/api/patients?')).length;
        fireEvent.click(screen.getByRole('button', { name: /nuevo paciente/i }));
        const dialog = await screen.findByRole('dialog');
        fireEvent.change(within(dialog).getByPlaceholderText('Nombre del paciente'), { target: { value: 'Juan' } });
        fireEvent.change(within(dialog).getByPlaceholderText('Apellido del paciente'), { target: { value: 'Pérez' } });
        fireEvent.change(within(dialog).getByPlaceholderText('Número de teléfono'), { target: { value: '1234567' } });
        fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));
        await waitFor(() => expect(api.post).toHaveBeenCalledWith('/api/patients', expect.anything()));
        await waitFor(() => expect(api.get.mock.calls.filter(([u]) => u.startsWith('/api/patients?')).length).toBeGreaterThan(before));
    });

    test('the form lists therapists from the users endpoint', async () => {
        await renderAs({ isAdmin: true });
        fireEvent.click(screen.getByRole('button', { name: /nuevo paciente/i }));
        const dialog = await screen.findByRole('dialog');
        expect(await within(dialog).findByText('Dr. López')).toBeInTheDocument();
        expect(api.get.mock.calls.some(([u]) => u.startsWith('/api/users?page=0&size=1000'))).toBe(true);
    });
});

describe('Patients – details', () => {
    const reportWithFile = {
        id: 7,
        title: 'Evaluación inicial',
        date: '2026-12-01T10:00:00',
        specialty: { name: 'Psicología' },
        doctor: { name: 'Dra. Pérez' },
        file: { downloadUrl: 'https://files/eval.pdf?dl' },
    };
    const reportWithoutFile = { ...reportWithFile, id: 8, title: 'Sin archivo', file: null };

    const withReports = (reports) => {
        api.get.mockImplementation((url) => {
            if (url.startsWith('/api/reports/all')) return Promise.resolve({ data: { reports } });
            if (url === '/api/reports/7/file') {
                return Promise.resolve({ data: { filename: 'eval.pdf', url: 'https://files/eval.pdf', download_url: 'https://files/eval.pdf?dl' } });
            }
            return mockGet(url);
        });
    };

    const openDetails = async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Ver paciente' }));
        return screen.findByRole('dialog');
    };

    test('shows phone, status, therapists and asks for the patient reports', async () => {
        withReports([reportWithFile]);
        await renderAs({ isAdmin: false });
        const dialog = await openDetails();

        expect(within(dialog).getByText('Ana García')).toBeInTheDocument();
        expect(within(dialog).getByText('1 terapeuta')).toBeInTheDocument();
        expect(within(dialog).getByText('Dra. Pérez', { selector: 'span' })).toBeInTheDocument();
        expect(await within(dialog).findByText('Evaluación inicial')).toBeInTheDocument();
        expect(within(dialog).getByText('1 informe')).toBeInTheDocument();
        expect(within(dialog).getByRole('columnheader', { name: 'Creado por' })).toBeInTheDocument();

        const url = api.get.mock.calls.map(([u]) => u).find((u) => u.startsWith('/api/reports/all'));
        const params = new URLSearchParams(url.split('?')[1]);
        expect(params.get('patientId')).toBe('1');
        expect(params.get('size')).toBe('100');
    });

    test('without reports it says so', async () => {
        await renderAs({ isAdmin: false });
        const dialog = await openDetails();
        expect(await within(dialog).findByText('Este paciente aún no tiene informes.')).toBeInTheDocument();
    });

    test('a report without a file cannot be opened or downloaded', async () => {
        withReports([reportWithoutFile]);
        await renderAs({ isAdmin: false });
        const dialog = await openDetails();
        const row = await within(dialog).findByRole('row', { name: /Sin archivo/ });
        expect(within(row).getByTitle('Ver archivo')).toBeDisabled();
        expect(within(row).getByTitle('Descargar archivo')).toBeDisabled();
    });

    test('failing to load the reports shows an error inside the details', async () => {
        api.get.mockImplementation((url) => (url.startsWith('/api/reports/all') ? Promise.reject(new Error('boom')) : mockGet(url)));
        await renderAs({ isAdmin: false });
        const dialog = await openDetails();
        expect(await within(dialog).findByText('Error al cargar los informes del paciente')).toBeInTheDocument();
    });

    test('a report file opens in the viewer', async () => {
        withReports([reportWithFile]);
        await renderAs({ isAdmin: false });
        const dialog = await openDetails();
        const row = await within(dialog).findByRole('row', { name: /Evaluación inicial/ });
        fireEvent.click(within(row).getByTitle('Ver archivo'));
        await waitFor(() => expect(api.get).toHaveBeenCalledWith('/api/reports/7/file'));
        expect(await screen.findByText('eval.pdf')).toBeInTheDocument();
    });

    test('a report file downloads through a link', async () => {
        const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
        withReports([reportWithFile]);
        await renderAs({ isAdmin: false });
        const dialog = await openDetails();
        const row = await within(dialog).findByRole('row', { name: /Evaluación inicial/ });
        fireEvent.click(within(row).getByTitle('Descargar archivo'));
        await waitFor(() => expect(click).toHaveBeenCalled());
        expect(click.mock.instances[0].href).toBe('https://files/eval.pdf?dl');
        click.mockRestore();
    });

    test('a download without a url shows the error inside the details', async () => {
        api.get.mockImplementation((url) => {
            if (url.startsWith('/api/reports/all')) return Promise.resolve({ data: { reports: [reportWithFile] } });
            if (url === '/api/reports/7/file') return Promise.resolve({ data: { filename: 'eval.pdf' } });
            return mockGet(url);
        });
        await renderAs({ isAdmin: false });
        const dialog = await openDetails();
        const row = await within(dialog).findByRole('row', { name: /Evaluación inicial/ });
        fireEvent.click(within(row).getByTitle('Descargar archivo'));
        expect(await within(dialog).findByText('No se encontró archivo para descargar')).toBeInTheDocument();
        expect(within(dialog).getByText('Evaluación inicial')).toBeInTheDocument();
    });

    test('a failed details load shows the error and keeps the list', async () => {
        api.get.mockImplementation((url) => (url === '/api/patients/1' ? Promise.reject(new Error('boom')) : mockGet(url)));
        await renderAs({ isAdmin: false });
        fireEvent.click(screen.getByRole('button', { name: 'Ver paciente' }));
        expect(await screen.findByText('Error al cargar los detalles del paciente')).toBeInTheDocument();
        expect(screen.getByText('Ana García')).toBeInTheDocument();
    });

    test('closing the details with Cerrar hides them', async () => {
        await renderAs({ isAdmin: false });
        const dialog = await openDetails();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Cerrar' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    test('assigning therapists posts each one, reloads and refreshes the details', async () => {
        api.post.mockResolvedValue({});
        await renderAs({ isAdmin: true });
        const dialog = await openDetails();
        fireEvent.click(await within(dialog).findByRole('button', { name: /agregar terapeutas$/i }));

        await screen.findByText('Agregar terapeutas', { selector: '.modal-title' });
        const assignDialog = screen
            .getAllByRole('dialog')
            .find(d => within(d).queryByText('Agregar terapeutas', { selector: '.modal-title' }));
        expect(within(assignDialog).queryByText('Dra. Pérez')).not.toBeInTheDocument();
        fireEvent.click(await within(assignDialog).findByText('Dr. López'));
        const detailCalls = api.get.mock.calls.filter(([u]) => u === '/api/patients/1').length;
        const listCalls = () => api.get.mock.calls.filter(([u]) => u.startsWith('/api/patients?')).length;
        const listCallsBefore = listCalls();
        fireEvent.click(within(assignDialog).getByRole('button', { name: 'Agregar (1)' }));

        await waitFor(() => expect(api.post).toHaveBeenCalledWith('/api/patients/1/doctors/20'));
        await waitFor(() => expect(api.get.mock.calls.filter(([u]) => u === '/api/patients/1').length).toBe(detailCalls + 1));
        expect(listCalls()).toBe(listCallsBefore + 1);
        await waitFor(() => expect(screen.queryByText('Agregar terapeutas', { selector: '.modal-title' })).not.toBeInTheDocument());
    });

    test('failing to assign therapists shows the error in the assign dialog', async () => {
        api.post.mockRejectedValue({ response: { status: 500, data: {} } });
        await renderAs({ isAdmin: true });
        fireEvent.click(await within(await openDetails()).findByRole('button', { name: /agregar terapeutas$/i }));
        await screen.findByText('Agregar terapeutas', { selector: '.modal-title' });
        const assignDialog = screen
            .getAllByRole('dialog')
            .find(d => within(d).queryByText('Agregar terapeutas', { selector: '.modal-title' }));
        fireEvent.click(await within(assignDialog).findByText('Dr. López'));
        fireEvent.click(within(assignDialog).getByRole('button', { name: 'Agregar (1)' }));

        expect(await within(assignDialog).findByText('Error al agregar terapeutas al paciente')).toBeInTheDocument();
        expect(screen.getAllByText('Ana García').length).toBeGreaterThan(0);
    });

    test('therapists are only requested when assigning them, and once', async () => {
        const userCalls = () => api.get.mock.calls.filter(([u]) => u.startsWith('/api/users')).length;
        await renderAs({ isAdmin: true });
        const dialog = await openDetails();
        expect(userCalls()).toBe(0);
        fireEvent.click(await within(dialog).findByRole('button', { name: /agregar terapeutas$/i }));
        await screen.findByText('Dr. López');
        expect(userCalls()).toBe(1);
    });

    test('closing the file viewer keeps the details open and the file can be reopened', async () => {
        withReports([reportWithFile]);
        await renderAs({ isAdmin: false });
        const dialog = await openDetails();
        const row = await within(dialog).findByRole('row', { name: /Evaluación inicial/ });
        fireEvent.click(within(row).getByTitle('Ver archivo'));
        await screen.findByText('eval.pdf');
        const viewer = screen.getAllByRole('dialog').find(d => within(d).queryByText('eval.pdf'));
        fireEvent.click(within(viewer).getByRole('button', { name: 'Cerrar' }));
        await waitFor(() => expect(screen.queryByText('eval.pdf')).not.toBeInTheDocument());
        expect(within(dialog).getByText('Evaluación inicial')).toBeInTheDocument();

        fireEvent.click(within(row).getByTitle('Ver archivo'));
        expect(await screen.findByText('eval.pdf')).toBeInTheDocument();
    });

    test('on phones the reports are cards that open the file', async () => {
        mockIsMobile = true;
        withReports([reportWithFile, reportWithoutFile]);
        await renderAs({ isAdmin: false });
        fireEvent.click(screen.getByRole('button', { name: 'Ver paciente Ana García' }));
        const dialog = await screen.findByRole('dialog');

        const withoutFile = await within(dialog).findByRole('button', { name: 'Abrir Sin archivo' });
        expect(within(dialog).queryByRole('table')).not.toBeInTheDocument();
        expect(within(withoutFile).getByRole('button', { name: 'Abrir' })).toBeDisabled();
        expect(within(withoutFile).getByRole('button', { name: 'Descargar' })).toBeDisabled();
        fireEvent.click(withoutFile);
        expect(api.get).not.toHaveBeenCalledWith('/api/reports/8/file');

        fireEvent.click(within(dialog).getByRole('button', { name: 'Abrir Evaluación inicial' }));
        expect(await screen.findByText('eval.pdf')).toBeInTheDocument();
    });
});

describe('Patients – therapist picker', () => {
    const lastDoctorParams = () => {
        const url = api.get.mock.calls.map(([u]) => u).filter((u) => u.startsWith('/api/users?')).pop();
        return new URLSearchParams(url.split('?')[1]);
    };

    beforeEach(() => {
        api.get.mockImplementation((url) => (url === '/api/specialties'
            ? Promise.resolve({ data: [{ id: 3, name: 'Psicología' }] })
            : mockGet(url)));
    });

    const dialogTitled = async (title) => {
        await screen.findByText(title, { selector: '.modal-title' });
        return screen.getAllByRole('dialog').find(d => within(d).queryByText(title, { selector: '.modal-title' }));
    };

    const searchAndClose = async (open, title) => {
        await renderAs({ isAdmin: true });
        await open();
        let dialog = await dialogTitled(title);

        fireEvent.change(within(dialog).getByLabelText('Buscar terapeuta por nombre'), { target: { value: 'López' } });
        await waitFor(() => expect(lastDoctorParams().get('name')).toBe('López'));
        fireEvent.change(within(dialog).getByLabelText('Filtrar por especialidad'), { target: { value: 'Psicología' } });
        await waitFor(() => expect(lastDoctorParams().get('specialties')).toBe('Psicología'));

        fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
        await waitFor(() => expect(screen.queryByText(title, { selector: '.modal-title' })).not.toBeInTheDocument());

        await open();
        dialog = await dialogTitled(title);
        expect(within(dialog).getByLabelText('Buscar terapeuta por nombre')).toHaveValue('');
        expect(within(dialog).getByLabelText('Filtrar por especialidad')).toHaveValue('');
        await waitFor(() => {
            expect(lastDoctorParams().has('name')).toBe(false);
            expect(lastDoctorParams().has('specialties')).toBe(false);
        });
    };

    test('the form searches therapists and clears the search on close', async () => {
        await searchAndClose(
            async () => fireEvent.click(screen.getByRole('button', { name: /nuevo paciente/i })),
            'Nuevo paciente'
        );
    });

    test('the assign dialog searches therapists and clears the search on close', async () => {
        await searchAndClose(async () => {
            if (!screen.queryByRole('dialog')) fireEvent.click(screen.getByRole('button', { name: 'Ver paciente' }));
            fireEvent.click(await screen.findByRole('button', { name: /agregar terapeutas$/i }));
        }, 'Agregar terapeutas');
    });
});

describe('Patients – opening one patient right after another', () => {
    const second = { id: 2, firstName: 'Bruno', lastName: 'Díaz', phone: '7654321', status: 'ACTIVE', doctors: [] };
    const reportOf = (id) => ({ id, title: `Informe de ${id}`, date: '2026-12-10T10:00:00' });
    const reportsUrl = (id) => new RegExp(`^/api/reports/all.*patientId=${id}$`);
    let pending;

    const hold = (pattern) => {
        const previous = api.get.getMockImplementation();
        api.get.mockImplementation((url) => {
            if (!pattern.test(url)) return previous(url);
            return new Promise((resolve, reject) => { pending = { resolve, reject }; });
        });
    };
    const click = (name, index) => fireEvent.click(screen.getAllByRole('button', { name })[index]);
    const closeDetails = async () => {
        fireEvent.click(await screen.findByRole('button', { name: 'Cerrar' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    };

    beforeEach(() => {
        pending = undefined;
        api.get.mockImplementation((url) => {
            if (url.startsWith('/api/patients?')) return Promise.resolve({ data: { content: [patient, second], totalPages: 1 } });
            if (url === '/api/patients/2') return Promise.resolve({ data: second });
            if (reportsUrl(1).test(url)) return Promise.resolve({ data: { reports: [reportOf(1)] } });
            if (reportsUrl(2).test(url)) return Promise.resolve({ data: { reports: [reportOf(2)] } });
            return mockGet(url);
        });
    });

    test.each([
        ['answer', () => pending.resolve({ data: { reports: [reportOf(1)] } })],
        ['fail', () => pending.reject(new Error('boom'))],
        ['are forbidden', () => pending.reject({ response: { status: 403, data: '' } })],
    ])('the reports of the first one are ignored when they %s late', async (_, finish) => {
        hold(reportsUrl(1));
        await renderAs({ isAdmin: true });
        click('Ver paciente', 0);
        await waitFor(() => expect(pending).toBeDefined());
        await closeDetails();

        click('Ver paciente', 1);
        const dialog = await screen.findByRole('dialog');
        expect(await within(dialog).findByText('Informe de 2')).toBeInTheDocument();
        await act(async () => finish());
        expect(within(dialog).getByText('Informe de 2')).toBeInTheDocument();
        expect(within(dialog).queryByText('Informe de 1')).not.toBeInTheDocument();
        expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();
    });

    test('a late first answer does not hide that the second one is still loading', async () => {
        hold(reportsUrl(1));
        await renderAs({ isAdmin: true });
        click('Ver paciente', 0);
        await waitFor(() => expect(pending).toBeDefined());
        const first = pending;
        await closeDetails();

        hold(reportsUrl(2));
        click('Ver paciente', 1);
        await waitFor(() => expect(pending).not.toBe(first));
        await act(async () => first.resolve({ data: { reports: [reportOf(1)] } }));
        expect(screen.getByText('Cargando informes...')).toBeInTheDocument();
        await act(async () => pending.resolve({ data: { reports: [reportOf(2)] } }));
        expect(screen.getByText('Informe de 2')).toBeInTheDocument();
    });

    test('late details of the first one do not replace the second one', async () => {
        hold(/^\/api\/patients\/1$/);
        await renderAs({ isAdmin: true });
        click('Ver paciente', 0);
        click('Ver paciente', 1);
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('Bruno Díaz')).toBeInTheDocument();
        await act(async () => pending.resolve({ data: patientDetails }));
        expect(within(dialog).getByText('Bruno Díaz')).toBeInTheDocument();
        expect(within(dialog).getByText('Informe de 2')).toBeInTheDocument();
    });

    test('the edit form keeps the patient that was opened last', async () => {
        hold(/^\/api\/patients\/1$/);
        await renderAs({ isAdmin: true });
        click('Editar paciente', 0);
        click('Editar paciente', 1);
        expect(await screen.findByDisplayValue('Bruno')).toBeInTheDocument();
        await act(async () => pending.resolve({ data: patientDetails }));
        expect(screen.getByDisplayValue('Bruno')).toBeInTheDocument();
    });
});

describe('Patients – therapists that fail after the patient was saved', () => {
    test('says the data was saved and the list shows it', async () => {
        let firstName = 'Ana';
        api.get.mockImplementation((url) => (url.startsWith('/api/patients?')
            ? Promise.resolve({ data: { content: [{ ...patient, firstName }], totalPages: 1 } })
            : mockGet(url)));
        api.put.mockImplementation(async (_, values) => { firstName = values.firstName; });
        api.post.mockRejectedValue({ response: { status: 500, data: {} } });
        await renderAs({ isAdmin: true });

        fireEvent.click(screen.getByRole('button', { name: 'Editar paciente' }));
        const dialog = await screen.findByRole('dialog');
        fireEvent.change(within(dialog).getByPlaceholderText('Nombre del paciente'), { target: { value: 'Analía' } });
        fireEvent.click(await within(dialog).findByText('Dr. López'));
        fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));

        expect(await within(dialog).findByText(/Los datos del paciente se guardaron/)).toBeInTheDocument();
        expect(await screen.findByText('Analía García')).toBeInTheDocument();
        expect(screen.queryByText('Ana García')).not.toBeInTheDocument();
    });
});
