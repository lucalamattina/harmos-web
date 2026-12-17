import React from 'react';
import { act, render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AdminPanel from './AdminPanel';
import { AuthContext } from '../../context/AuthContext';
import { ConfirmProvider } from '../../context/ConfirmContext';
import api from '../../api/api';

jest.mock('../../api/api', () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

const ana = {
    id: 1, name: 'Ana Paz', firstName: 'Ana', lastName: 'Paz', email: 'ana@harmos.example.com',
    phone: '11-4455-1023', specialty: null, roles: ['ADMINISTRATOR'],
};
const leo = {
    id: 2, name: 'Leo Gil', firstName: 'Leo', lastName: 'Gil', email: 'leo@harmos.example.com',
    phone: '11-4455-2000', specialty: null, roles: ['DOCTOR'],
};
const mia = {
    id: 3, name: 'Mía Sol', firstName: 'Mía', lastName: 'Sol', email: 'mia@harmos.example.com',
    phone: '11-4455-2001', specialty: 'Psicología', roles: ['DOCTOR'],
};
const otherAdmin = {
    id: 4, name: 'Eva Ríos', firstName: 'Eva', lastName: 'Ríos', email: 'eva@harmos.example.com',
    phone: '11-4455-2002', specialty: null, roles: ['ADMINISTRATOR'],
};
const psychology = { id: 10, name: 'Psicología' };
const speech = { id: 11, name: 'Fonoaudiología' };

let totalPages;

const userRequests = () => api.get.mock.calls.map(([url]) => url).filter((url) => url.startsWith('/api/users?'));
const lastUserRequest = () => userRequests().at(-1);
const specialtyRequests = () => api.get.mock.calls.filter(([url]) => url === '/api/specialties');

const renderPanel = async ({ isAdmin = true } = {}) => {
    render(
        <MemoryRouter>
            <AuthContext.Provider value={{ isAdmin, isAuthenticated: true, currentUser: { id: 1 } }}>
                <ConfirmProvider>
                    <AdminPanel />
                </ConfirmProvider>
            </AuthContext.Provider>
        </MemoryRouter>
    );
    if (isAdmin) await screen.findByRole('cell', { name: 'Ana Paz' });
};

const dialog = () => screen.findByRole('dialog');
const dialogClosed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
const openUserAction = async (title, index) => {
    fireEvent.click(screen.getAllByTitle(title)[index]);
    return dialog();
};
const openNewUser = async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Nuevo usuario' }));
    return dialog();
};
const type = (container, placeholder, value) =>
    fireEvent.change(within(container).getByPlaceholderText(placeholder), { target: { value } });
const filterByName = async (value) => {
    fireEvent.change(screen.getByLabelText('Buscar por nombre'), { target: { value } });
    await waitFor(() => expect(lastUserRequest()).toBe(`/api/users?name=${value}&page=0&size=10`));
};
const save = (container) => fireEvent.click(within(container).getByRole('button', { name: 'Guardar' }));
const acceptConfirm = async (message) => {
    await screen.findByText(message);
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }));
};
const specialtiesTab = () => {
    fireEvent.click(screen.getByRole('tab', { name: 'Especialidades' }));
    return within(screen.getByRole('tabpanel', { name: 'Especialidades' }));
};
const openSpecialty = async (name, button) => {
    const row = specialtiesTab().getByRole('row', { name: new RegExp(name) });
    fireEvent.click(within(row).getAllByRole('button')[button]);
    return dialog();
};

const fillNewUser = (form) => {
    type(form, 'Nombre del usuario', 'Eva');
    type(form, 'Apellido del usuario', 'Ríos');
    type(form, 'correo@ejemplo.com', 'eva@harmos.example.com');
    type(form, 'Número de teléfono', '11-4455-3000');
    type(form, 'Contraseña (mínimo 8 caracteres)', 'secreta1');
};

beforeEach(() => {
    jest.clearAllMocks();
    totalPages = 1;
    window.HTMLElement.prototype.scrollIntoView = jest.fn();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    api.get.mockImplementation(async (url) => {
        if (url === '/api/specialties') return { data: [psychology, speech] };
        const page = Number(new URLSearchParams(url.split('?')[1]).get('page'));
        return { data: { content: [ana, leo, mia, otherAdmin], number: page, totalPages, totalElements: 4, size: 10 } };
    });
    api.post.mockResolvedValue({ data: {} });
    api.put.mockResolvedValue({ data: {} });
    api.delete.mockResolvedValue({});
});

afterEach(() => console.error.mockRestore());

describe('AdminPanel – access and loading', () => {
    test('a therapist sees the forbidden page and nothing is requested', async () => {
        await renderPanel({ isAdmin: false });
        expect(screen.queryByText('Panel de administración')).not.toBeInTheDocument();
        expect(api.get).not.toHaveBeenCalled();
    });

    test('lists users and warns about the therapists without specialty', async () => {
        await renderPanel();
        expect(userRequests()).toEqual(['/api/users?page=0&size=10']);
        expect(specialtyRequests()).toHaveLength(1);
        const row = screen.getByRole('row', { name: /Leo Gil/ });
        expect(within(row).getByRole('cell', { name: 'Sin especialidad' })).toBeInTheDocument();
        expect(row).toHaveTextContent('leo@harmos.example.com');
    });

    test.each([
        ['the own account', 'Ana Paz', 'Administración', ['Editar usuario']],
        ['another administrator', 'Eva Ríos', 'Administración', ['Editar usuario', 'Eliminar usuario']],
        ['a therapist', 'Mía Sol', 'Psicología', ['Editar usuario', 'Asignar especialidad', 'Eliminar usuario']],
    ])('%s shows its specialty and only the actions that apply', async (_, name, specialty, actions) => {
        await renderPanel();
        const row = screen.getByRole('row', { name: new RegExp(name) });
        expect(within(row).getByRole('cell', { name: specialty })).toBeInTheDocument();
        expect(within(row).getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual(actions);

        const card = screen.getByRole('heading', { name }).parentElement;
        expect(within(card).getByText(specialty)).toBeInTheDocument();
        expect(within(card).getAllByRole('button').map((button) => button.title)).toEqual(actions);
    });

    test('a long email wraps after the @', async () => {
        await renderPanel();
        const emailCell = within(screen.getByRole('row', { name: /Leo Gil/ })).getAllByRole('cell')[1];
        expect(emailCell.innerHTML).toBe('leo@<wbr>harmos.example.com');
    });

    test.each([
        ['users', '/api/users', 'Error al cargar usuarios'],
        ['specialties', '/api/specialties', 'Error al cargar especialidades'],
    ])('a failed load of %s shows an alert', async (_, failing, message) => {
        const ok = api.get.getMockImplementation();
        api.get.mockImplementation((url) => (url.startsWith(failing) ? Promise.reject(new Error('boom')) : ok(url)));
        render(
            <AuthContext.Provider value={{ isAdmin: true, currentUser: { id: 1 } }}>
                <ConfirmProvider><AdminPanel /></ConfirmProvider>
            </AuthContext.Provider>
        );
        expect(await screen.findByText(message)).toBeInTheDocument();
        expect(screen.getByText('Panel de administración')).toBeInTheDocument();
    });
});

describe('AdminPanel – filters and pages', () => {
    test('filters by name, email and specialty, and clears them', async () => {
        await renderPanel();
        fireEvent.change(screen.getByLabelText('Buscar por nombre'), { target: { value: 'Ana' } });
        await waitFor(() => expect(lastUserRequest()).toBe('/api/users?name=Ana&page=0&size=10'));
        fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ana@' } });
        fireEvent.change(screen.getByLabelText('Especialidad'), { target: { value: 'Psicología' } });
        await waitFor(() => expect(lastUserRequest()).toBe(
            '/api/users?email=ana%40&name=Ana&specialties=Psicolog%C3%ADa&page=0&size=10'
        ));
        fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
        await waitFor(() => expect(lastUserRequest()).toBe('/api/users?page=0&size=10'));
        expect(screen.getByLabelText('Buscar por nombre')).toHaveValue('');
        expect(screen.getByLabelText('Especialidad')).toHaveValue('');
    });

    test('changing page keeps the filters', async () => {
        totalPages = 3;
        await renderPanel();
        await filterByName('Ana');
        fireEvent.click(await screen.findByRole('button', { name: 'Página 2' }));
        await waitFor(() => expect(lastUserRequest()).toBe('/api/users?name=Ana&page=1&size=10'));
        expect(await screen.findByRole('button', { name: 'Página 2', current: 'page' })).toBeInTheDocument();
    });

    test('changing a filter on another page asks only for the first page', async () => {
        totalPages = 3;
        await renderPanel();
        fireEvent.click(await screen.findByRole('button', { name: 'Página 2' }));
        await waitFor(() => expect(lastUserRequest()).toBe('/api/users?page=1&size=10'));
        await filterByName('Ana');
        expect(userRequests()).toEqual([
            '/api/users?page=0&size=10', '/api/users?page=1&size=10', '/api/users?name=Ana&page=0&size=10',
        ]);
    });

    test('typing a name makes a single request and does not reload the specialties', async () => {
        await renderPanel();
        ['A', 'An', 'Ana'].forEach((value) =>
            fireEvent.change(screen.getByLabelText('Buscar por nombre'), { target: { value } }));
        await waitFor(() => expect(lastUserRequest()).toBe('/api/users?name=Ana&page=0&size=10'));
        expect(userRequests()).toHaveLength(2);
        expect(specialtyRequests()).toHaveLength(1);
    });

    test('a slow answer to an old filter does not replace the current one', async () => {
        const ok = api.get.getMockImplementation();
        let answerOld;
        api.get.mockImplementation((url) => {
            if (url.includes('name=Old')) return new Promise((resolve) => { answerOld = resolve; });
            return ok(url);
        });
        await renderPanel();
        await filterByName('Old');
        await filterByName('Ana');
        await act(async () => answerOld({ data: { content: [{ ...leo, name: 'Old Result' }], number: 0, totalPages: 1, size: 10 } }));
        expect(screen.queryByRole('cell', { name: 'Old Result' })).not.toBeInTheDocument();
        expect(screen.getByRole('cell', { name: 'Ana Paz' })).toBeInTheDocument();
    });

    test('a load error goes away when the next load works', async () => {
        await renderPanel();
        const ok = api.get.getMockImplementation();
        api.get.mockRejectedValue(new Error('boom'));
        await filterByName('Ana');
        expect(await screen.findByText('Error al cargar usuarios')).toBeInTheDocument();
        api.get.mockImplementation(ok);
        await filterByName('Leo');
        await waitFor(() => expect(screen.queryByText('Error al cargar usuarios')).not.toBeInTheDocument());
    });
});

describe('AdminPanel – reload after a change', () => {
    const filtered = async () => {
        totalPages = 3;
        await renderPanel();
        await filterByName('Ana');
        fireEvent.click(await screen.findByRole('button', { name: 'Página 2' }));
        await waitFor(() => expect(lastUserRequest()).toBe('/api/users?name=Ana&page=1&size=10'));
    };
    const reloadsSamePage = async () => {
        await waitFor(() => expect(userRequests()).toHaveLength(4));
        expect(lastUserRequest()).toBe('/api/users?name=Ana&page=1&size=10');
        expect(screen.getByLabelText('Buscar por nombre')).toHaveValue('Ana');
    };

    test('saving', async () => {
        await filtered();
        save(await openUserAction('Editar usuario', 0));
        await reloadsSamePage();
    });

    test('deleting', async () => {
        await filtered();
        await openUserAction('Eliminar usuario', 0);
        await acceptConfirm('¿Seguro que querés eliminar a Leo Gil?');
        await reloadsSamePage();
    });

    test('assigning', async () => {
        await filtered();
        const form = await openUserAction('Asignar especialidad', 0);
        fireEvent.change(within(form).getByRole('combobox'), { target: { value: '10' } });
        fireEvent.click(within(form).getByRole('button', { name: 'Asignar especialidad' }));
        await reloadsSamePage();
    });

    test('deleting the last user of the last page goes back to the previous one', async () => {
        await filtered();
        totalPages = 1;
        await openUserAction('Eliminar usuario', 0);
        await acceptConfirm('¿Seguro que querés eliminar a Leo Gil?');
        await waitFor(() => expect(lastUserRequest()).toBe('/api/users?name=Ana&page=0&size=10'));
    });
});

describe('AdminPanel – user form', () => {
    test('creates a user and reloads the list', async () => {
        await renderPanel();
        const form = await openNewUser();
        expect(within(form).getByText('Nuevo usuario')).toBeInTheDocument();
        fillNewUser(form);
        const [specialty, role] = within(form).getAllByRole('combobox');
        fireEvent.change(specialty, { target: { value: 'Fonoaudiología' } });
        fireEvent.change(role, { target: { value: 'ADMINISTRATOR' } });
        save(form);

        await waitFor(() => expect(api.post).toHaveBeenCalledWith('/api/users', {
            email: 'eva@harmos.example.com', firstName: 'Eva', lastName: 'Ríos', phone: '11-4455-3000',
            specialty: 'Fonoaudiología', roles: ['ADMINISTRATOR'], password: 'secreta1',
        }));
        await dialogClosed();
        expect(userRequests()).toHaveLength(2);
    });

    test('an empty form shows every error and blocks saving until they are fixed', async () => {
        await renderPanel();
        const form = await openNewUser();
        save(form);
        for (const message of [
            'Corregí los errores antes de continuar.', 'El nombre es obligatorio.', 'El apellido es obligatorio.',
            'El email es obligatorio.', 'El teléfono es obligatorio.', 'La contraseña es obligatoria.',
        ]) expect(await within(form).findByText(message)).toBeInTheDocument();
        expect(api.post).not.toHaveBeenCalled();
        expect(window.HTMLElement.prototype.scrollIntoView).toHaveBeenCalled();
        expect(within(form).getByPlaceholderText('Nombre del usuario')).toHaveClass('error-input');
        expect(within(form).getByRole('button', { name: 'Guardar' })).toBeDisabled();

        fillNewUser(form);
        expect(within(form).queryByText('Corregí los errores antes de continuar.')).not.toBeInTheDocument();
        expect(within(form).getByRole('button', { name: 'Guardar' })).toBeEnabled();
    });

    test.each([
        ['Nombre del usuario', 'A', 'El nombre debe tener al menos 2 caracteres.'],
        ['Nombre del usuario', 'a'.repeat(51), 'El nombre no puede exceder 50 caracteres.'],
        ['Apellido del usuario', 'B', 'El apellido debe tener al menos 2 caracteres.'],
        ['Apellido del usuario', 'b'.repeat(51), 'El apellido no puede exceder 50 caracteres.'],
        ['correo@ejemplo.com', 'sin-arroba', 'Ingresá un email válido.'],
        ['correo@ejemplo.com', `${'c'.repeat(100)}@a.com`, 'El email no puede exceder 100 caracteres.'],
        ['Nombre del usuario', '   ', 'El nombre es obligatorio.'],
        ['Nombre del usuario', ' A ', 'El nombre debe tener al menos 2 caracteres.'],
        ['correo@ejemplo.com', `${'c'.repeat(95)}@a.com`, 'El email no puede exceder 100 caracteres.'],
        ['Número de teléfono', '123456', 'Ingresá un número de teléfono válido (7-20 dígitos).'],
        ['Número de teléfono', ' 123456 ', 'Ingresá un número de teléfono válido (7-20 dígitos).'],
        ['Número de teléfono', '1'.repeat(21), 'Ingresá un número de teléfono válido (7-20 dígitos).'],
        ['Número de teléfono', '11-4455-ABCD', 'Ingresá un número de teléfono válido (7-20 dígitos).'],
        ['Contraseña (mínimo 8 caracteres)', '1234567', 'La contraseña debe tener al menos 8 caracteres.'],
        ['Contraseña (mínimo 8 caracteres)', '1'.repeat(51), 'La contraseña no puede exceder 50 caracteres.'],
    ])('%s: "%s" is rejected when leaving the field', async (placeholder, value, message) => {
        await renderPanel();
        const form = await openNewUser();
        type(form, placeholder, value);
        expect(within(form).queryByText(message)).not.toBeInTheDocument();
        fireEvent.blur(within(form).getByPlaceholderText(placeholder));
        expect(within(form).getByText(message)).toBeInTheDocument();
    });

    test.each([0, 1])('edits a user without asking for a password (button %i)', async (index) => {
        const user = [ana, leo][index];
        await renderPanel();
        const form = await openUserAction('Editar usuario', index);
        expect(within(form).getByText('Editar usuario')).toBeInTheDocument();
        expect(within(form).getByPlaceholderText('Nombre del usuario')).toHaveValue(user.firstName);
        expect(within(form).getByPlaceholderText('Apellido del usuario')).toHaveValue(user.lastName);
        expect(within(form).getByPlaceholderText('correo@ejemplo.com')).toHaveValue(user.email);
        expect(within(form).getByPlaceholderText('correo@ejemplo.com')).toBeDisabled();
        expect(within(form).queryByPlaceholderText(/Contraseña/)).not.toBeInTheDocument();
        type(form, 'Número de teléfono', '11-9999-0000');
        save(form);
        await waitFor(() => expect(api.put).toHaveBeenCalledWith(`/api/users/${user.id}`, {
            firstName: user.firstName, lastName: user.lastName, phone: '11-9999-0000',
            specialty: user.specialty || '', roles: user.roles,
        }));
        await dialogClosed();
    });

    describe('table buttons', () => {
        const clickInRow = async (index) => {
            await renderPanel();
            fireEvent.click(within(screen.getByRole('row', { name: /Leo Gil/ })).getAllByRole('button')[index]);
            return dialog();
        };

        test('edit', async () => {
            const form = await clickInRow(0);
            expect(within(form).getByPlaceholderText('correo@ejemplo.com')).toHaveValue(leo.email);
        });

        test('assign', async () => {
            const form = await clickInRow(1);
            fireEvent.change(within(form).getByRole('combobox'), { target: { value: '10' } });
            fireEvent.click(within(form).getByRole('button', { name: 'Asignar especialidad' }));
            await waitFor(() => expect(api.post).toHaveBeenCalledWith('/api/users/2/specialties/10'));
            await dialogClosed();
        });

        test('delete', async () => {
            await clickInRow(2);
            await acceptConfirm('¿Seguro que querés eliminar a Leo Gil?');
            await waitFor(() => expect(api.delete).toHaveBeenCalledWith('/api/users/2'));
            await dialogClosed();
        });
    });

    test.each([
        ['Nombre del usuario', 'Al'],
        ['Nombre del usuario', 'a'.repeat(50)],
        ['Apellido del usuario', 'b'.repeat(50)],
        ['correo@ejemplo.com', `${'c'.repeat(94)}@a.com`],
        ['Número de teléfono', '1234567'],
        ['Número de teléfono', '1'.repeat(20)],
        ['Número de teléfono', ' +54 (11) 4455-10 '],
        ['Contraseña (mínimo 8 caracteres)', '12345678'],
        ['Contraseña (mínimo 8 caracteres)', '1'.repeat(50)],
    ])('%s: "%s" is accepted', async (placeholder, value) => {
        await renderPanel();
        const form = await openNewUser();
        type(form, placeholder, value);
        fireEvent.blur(within(form).getByPlaceholderText(placeholder));
        expect(within(form).getByPlaceholderText(placeholder)).not.toHaveClass('error-input');
        expect(within(form).getByRole('button', { name: 'Guardar' })).toBeEnabled();
    });

    test('shows the character count, the phone help and hides the password', async () => {
        await renderPanel();
        const form = await openNewUser();
        type(form, 'Nombre del usuario', 'Eva');
        type(form, 'correo@ejemplo.com', 'eva@a.com');
        expect(within(form).getByText('3/50 caracteres')).toBeInTheDocument();
        expect(within(form).getByText('9/100 caracteres')).toBeInTheDocument();
        expect(within(form).getAllByText('0/50 caracteres')).toHaveLength(2);
        expect(within(form).getByText('Con código de área, por ejemplo 11-4455-1023.')).toBeInTheDocument();
        expect(within(form).queryByText(/\/20 caracteres/)).not.toBeInTheDocument();
        expect(within(form).getByPlaceholderText(/Contraseña/)).toHaveAttribute('type', 'password');
        expect(within(form).getByPlaceholderText('Número de teléfono')).toHaveAttribute('maxlength', '20');
    });

    test('cancelling clears the errors', async () => {
        await renderPanel();
        const form = await openNewUser();
        save(form);
        expect(await within(form).findByText('El nombre es obligatorio.')).toBeInTheDocument();
        fireEvent.click(within(form).getByRole('button', { name: 'Cancelar' }));
        await dialogClosed();
        const clean = await openNewUser();
        expect(within(clean).queryByText(/obligatori/)).not.toBeInTheDocument();
        expect(within(clean).queryByText('Corregí los errores antes de continuar.')).not.toBeInTheDocument();
        expect(within(clean).getByRole('button', { name: 'Guardar' })).toBeEnabled();
        type(clean, 'Nombre del usuario', 'E');
        expect(within(clean).queryByText(/al menos 2 caracteres/)).not.toBeInTheDocument();
        type(clean, 'Nombre del usuario', 'Eva');
        fireEvent.blur(within(clean).getByPlaceholderText('Nombre del usuario'));
        expect(within(clean).getByRole('button', { name: 'Guardar' })).toBeEnabled();
    });

    test.each([
        ['error', { error: 'El email ya existe' }, 'El email ya existe'],
        ['message', { message: 'Datos inválidos' }, 'Datos inválidos'],
        ['no detail', undefined, 'Error al guardar usuario'],
    ])('an API failure with %s stays in the form', async (_, data, message) => {
        api.post.mockRejectedValue({ response: { data } });
        await renderPanel();
        const form = await openNewUser();
        fillNewUser(form);
        save(form);
        expect(await within(form).findByText(message)).toBeInTheDocument();
        expect(within(form).getByPlaceholderText('Nombre del usuario')).toHaveValue('Eva');
        expect(userRequests()).toHaveLength(1);
    });

    test('shows next to each field what the API rejects', async () => {
        api.post.mockRejectedValue({ response: { status: 400, data: { errors: { email: 'Ingresá un email válido.' } } } });
        await renderPanel();
        const form = await openNewUser();
        fillNewUser(form);
        save(form);
        expect(await within(form).findByText('Ingresá un email válido.')).toBeInTheDocument();
        expect(within(form).getByText('Corregí los errores antes de continuar.')).toBeInTheDocument();
        expect(within(form).getByPlaceholderText('correo@ejemplo.com')).toHaveClass('error-input');
    });

    test('explains a rejected value that is not in the form', async () => {
        api.post.mockRejectedValue({ response: { status: 400, data: { errors: { other: 'Valor inválido.' } } } });
        await renderPanel();
        const form = await openNewUser();
        fillNewUser(form);
        save(form);
        expect(await within(form).findByText('Valor inválido.')).toBeInTheDocument();
    });

    test('a server error keeps the generic message', async () => {
        api.post.mockRejectedValue({ response: { status: 500, data: { error: 'An unexpected error occurred' } } });
        await renderPanel();
        const form = await openNewUser();
        fillNewUser(form);
        save(form);
        expect(await within(form).findByText('Error al guardar usuario')).toBeInTheDocument();
    });

    test('cancelling an edit leaves the next new user empty', async () => {
        await renderPanel();
        const form = await openUserAction('Editar usuario', 0);
        fireEvent.click(within(form).getByRole('button', { name: 'Cancelar' }));
        await dialogClosed();
        const empty = await openNewUser();
        expect(within(empty).getByPlaceholderText('Nombre del usuario')).toHaveValue('');
        expect(within(empty).getByPlaceholderText(/Contraseña/)).toBeInTheDocument();
        expect(within(empty).getAllByRole('combobox')[1]).toHaveValue('DOCTOR');
    });
});

describe('AdminPanel – delete and assign', () => {
    test('deletes a user after confirming', async () => {
        await renderPanel();
        await openUserAction('Eliminar usuario', 0);
        await acceptConfirm('¿Seguro que querés eliminar a Leo Gil?');
        await waitFor(() => expect(api.delete).toHaveBeenCalledWith('/api/users/2'));
        await waitFor(() => expect(userRequests()).toHaveLength(2));
        await dialogClosed();
    });

    test('a failed delete shows an alert', async () => {
        api.delete.mockRejectedValue(new Error('boom'));
        await renderPanel();
        await openUserAction('Eliminar usuario', 0);
        await acceptConfirm('¿Seguro que querés eliminar a Leo Gil?');
        expect(await screen.findByText('Error al eliminar usuario')).toBeInTheDocument();
        expect(userRequests()).toHaveLength(1);
    });

    test('warns that schedules and announcements are deleted with the user', async () => {
        await renderPanel();
        const confirmDialog = await openUserAction('Eliminar usuario', 0);
        expect(within(confirmDialog).getByRole('alert')).toHaveTextContent(
            'También se eliminan sus horarios y sus anuncios. Esta acción no se puede deshacer.'
        );
    });

    test('explains in the dialog why a user with reports cannot be deleted', async () => {
        const error = 'No se puede eliminar este usuario porque tiene informes.';
        api.delete.mockRejectedValue({ response: { status: 409, data: { error } } });
        await renderPanel();
        await openUserAction('Eliminar usuario', 0);
        await acceptConfirm('¿Seguro que querés eliminar a Leo Gil?');
        expect(await within(screen.getByRole('dialog')).findByText(error)).toBeInTheDocument();
    });

    test('a server error on delete keeps the generic message', async () => {
        api.delete.mockRejectedValue({ response: { status: 500, data: { error: 'An unexpected error occurred' } } });
        await renderPanel();
        await openUserAction('Eliminar usuario', 0);
        await acceptConfirm('¿Seguro que querés eliminar a Leo Gil?');
        expect(await within(screen.getByRole('dialog')).findByText('Error al eliminar usuario')).toBeInTheDocument();
    });

    test('assigns a specialty and starts empty for the next user', async () => {
        await renderPanel();
        const form = await openUserAction('Asignar especialidad', 0);
        expect(within(form).getByRole('combobox')).toHaveValue('');
        fireEvent.change(within(form).getByRole('combobox'), { target: { value: '11' } });
        fireEvent.click(within(form).getByRole('button', { name: 'Asignar especialidad' }));
        await waitFor(() => expect(api.post).toHaveBeenCalledWith('/api/users/2/specialties/11'));
        await dialogClosed();
        expect(userRequests()).toHaveLength(2);
        expect(within(await openUserAction('Asignar especialidad', 1)).getByRole('combobox')).toHaveValue('');
    });

    test('a failed assignment is explained in the form and forgotten when it closes', async () => {
        api.post.mockRejectedValue(new Error('boom'));
        await renderPanel();
        const form = await openUserAction('Asignar especialidad', 0);
        fireEvent.change(within(form).getByRole('combobox'), { target: { value: '10' } });
        fireEvent.click(within(form).getByRole('button', { name: 'Asignar especialidad' }));
        expect(await within(form).findByText('Error al asignar especialidad')).toBeInTheDocument();
        fireEvent.click(within(form).getByRole('button', { name: 'Close' }));
        await dialogClosed();
        expect(screen.queryByText('Error al asignar especialidad')).not.toBeInTheDocument();
        const next = await openUserAction('Asignar especialidad', 1);
        expect(within(next).queryByText('Error al asignar especialidad')).not.toBeInTheDocument();
    });
});

describe('AdminPanel – specialties', () => {
    const openNew = async () => {
        fireEvent.click(specialtiesTab().getByRole('button', { name: 'Nueva especialidad' }));
        return dialog();
    };

    test('creates a specialty and reloads only the specialties', async () => {
        await renderPanel();
        const form = await openNew();
        type(form, 'Nombre de la especialidad', 'Nutrición');
        save(form);
        await waitFor(() => expect(api.post).toHaveBeenCalledWith('/api/specialties', { name: 'Nutrición' }));
        await dialogClosed();
        expect(specialtyRequests()).toHaveLength(2);
        expect(userRequests()).toHaveLength(1);
    });

    test('edits a specialty', async () => {
        await renderPanel();
        const form = await openSpecialty('Psicología', 0);
        expect(within(form).getByText('Editar especialidad')).toBeInTheDocument();
        expect(within(form).getAllByRole('textbox')).toHaveLength(1);
        type(form, 'Nombre de la especialidad', 'Psicología clínica');
        save(form);
        await waitFor(() => expect(api.put).toHaveBeenCalledWith('/api/specialties/10', { name: 'Psicología clínica' }));
        await dialogClosed();
    });

    test('validates the name', async () => {
        await renderPanel();
        const form = await openNew();
        save(form);
        expect(await within(form).findByText('El nombre de la especialidad es obligatorio.')).toBeInTheDocument();
        expect(within(form).getByText('Corregí los errores antes de continuar.')).toBeInTheDocument();
        expect(within(form).getByRole('button', { name: 'Guardar' })).toBeDisabled();
        type(form, 'Nombre de la especialidad', 'N');
        expect(within(form).getByText('El nombre debe tener al menos 2 caracteres.')).toBeInTheDocument();
        type(form, 'Nombre de la especialidad', 'n'.repeat(101));
        expect(within(form).getByText('El nombre no puede exceder 100 caracteres.')).toBeInTheDocument();
        expect(api.post).not.toHaveBeenCalled();
    });

    test('accepts the longest name and counts it', async () => {
        await renderPanel();
        const form = await openNew();
        type(form, 'Nombre de la especialidad', 'n'.repeat(100));
        expect(within(form).getByText('100/100 caracteres')).toBeInTheDocument();
        save(form);
        await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1));
        await dialogClosed();
    });

    test('an API failure stays in the form', async () => {
        api.post.mockRejectedValue({ response: { data: { error: 'Ya existe' } } });
        await renderPanel();
        const form = await openNew();
        type(form, 'Nombre de la especialidad', 'Nutrición');
        save(form);
        expect(await within(form).findByText('Ya existe')).toBeInTheDocument();
    });

    test('deletes a specialty after confirming', async () => {
        await renderPanel();
        await openSpecialty('Fonoaudiología', 1);
        await acceptConfirm('¿Seguro que querés eliminar la especialidad Fonoaudiología?');
        await waitFor(() => expect(api.delete).toHaveBeenCalledWith('/api/specialties/11'));
        await waitFor(() => expect(specialtyRequests()).toHaveLength(2));
        await dialogClosed();
    });

    test('a failed delete shows an alert', async () => {
        api.delete.mockRejectedValue(new Error('boom'));
        await renderPanel();
        await openSpecialty('Fonoaudiología', 1);
        await acceptConfirm('¿Seguro que querés eliminar la especialidad Fonoaudiología?');
        expect(await screen.findByText('Error al eliminar especialidad')).toBeInTheDocument();
    });

    test('explains in the dialog why a specialty with reports cannot be deleted', async () => {
        const error = 'No se puede eliminar esta especialidad porque tiene informes.';
        api.delete.mockRejectedValue({ response: { status: 409, data: { error } } });
        await renderPanel();
        await openSpecialty('Fonoaudiología', 1);
        await acceptConfirm('¿Seguro que querés eliminar la especialidad Fonoaudiología?');
        expect(await within(screen.getByRole('dialog')).findByText(error)).toBeInTheDocument();
    });
});
