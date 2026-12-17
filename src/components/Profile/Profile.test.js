import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import Profile from './Profile';
import api from '../../api/api';
import { AuthContext } from '../../context/AuthContext';

jest.mock('../../api/api', () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn() },
}));

// Minimal unsigned JWT whose payload carries `sub`.
const fakeJwt = (payload) => `x.${btoa(JSON.stringify(payload))}.y`;

beforeEach(() => {
    jest.clearAllMocks();
    localStorage.setItem('token', fakeJwt({ sub: '42', roles: ['DOCTOR'] }));
    api.get.mockImplementation((url) => {
        if (url === '/api/users/42') return Promise.resolve({ data: { name: 'Dra. Pérez', email: 'p@example.com' } });
        return Promise.resolve({ data: {} });
    });
});

afterEach(() => localStorage.clear());

const renderProfile = (isAdmin = false) =>
    render(
        <AuthContext.Provider value={{ isAdmin }}>
            <Profile />
        </AuthContext.Provider>
    );

test('shows profile data as text, without the nonexistent institution field', async () => {
    renderProfile();

    expect(await screen.findByText('Dra. Pérez')).toBeInTheDocument();
    expect(screen.queryByText(/Institución/)).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByText('Sin especialidad asignada')).toBeInTheDocument();
});

test.each([false, true])('never lists patients (admin: %s)', async (isAdmin) => {
    renderProfile(isAdmin);

    expect(await screen.findByText('Dra. Pérez')).toBeInTheDocument();
    expect(screen.queryByText(/mis pacientes/i)).not.toBeInTheDocument();
    expect(api.get.mock.calls.map(([url]) => url)).toEqual(['/api/users/42']);
});

test('the admin profile has no specialty', async () => {
    renderProfile(true);

    expect(await screen.findByText('Dra. Pérez')).toBeInTheDocument();
    expect(screen.queryByText('Especialidad')).not.toBeInTheDocument();
});

describe('change password', () => {
    const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
    const save = () => fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    const openForm = async () => {
        renderProfile();
        fireEvent.click(await screen.findByRole('button', { name: 'Cambiar contraseña' }));
    };
    const fill = (confirm = 'Nueva1234') => {
        type('Contraseña actual', 'Actual123');
        type('Contraseña nueva', 'Nueva1234');
        type('Repetir contraseña nueva', confirm);
    };

    test('sends both passwords, closes the form and confirms it', async () => {
        api.post.mockResolvedValue({});
        await openForm();
        fill();
        save();

        expect(await screen.findByText('Cambiaste tu contraseña.')).toBeInTheDocument();
        expect(api.post).toHaveBeenCalledWith('/api/users/me/password', { currentPassword: 'Actual123', newPassword: 'Nueva1234' });
        expect(screen.queryByLabelText('Contraseña actual')).not.toBeInTheDocument();
    });

    test('an empty form explains what is missing', async () => {
        await openForm();
        save();

        expect(screen.getByText('Ingresá tu contraseña actual.')).toBeInTheDocument();
        expect(screen.getByText('La contraseña no cumple todos los requisitos.')).toBeInTheDocument();
        expect(screen.getByText('Repetí la contraseña nueva.')).toBeInTheDocument();
        expect(api.post).not.toHaveBeenCalled();
    });

    test.each(['corta1A', 'sinmayuscula1', 'SINMINUSCULA1', 'SinNumeros'])('rejects "%s"', async (password) => {
        await openForm();
        fill(password);
        type('Contraseña nueva', password);
        save();

        expect(screen.getByText('La contraseña no cumple todos los requisitos.')).toBeInTheDocument();
        expect(api.post).not.toHaveBeenCalled();
    });

    test('both new passwords have to match, and fixing either one is enough', async () => {
        api.post.mockResolvedValue({});
        await openForm();
        fill('Nueva12345');
        save();
        expect(screen.getByText('Las contraseñas no coinciden.')).toBeInTheDocument();
        expect(api.post).not.toHaveBeenCalled();

        type('Contraseña nueva', 'Nueva12345');
        expect(screen.queryByText('Las contraseñas no coinciden.')).not.toBeInTheDocument();
        save();
        expect(await screen.findByText('Cambiaste tu contraseña.')).toBeInTheDocument();
    });

    test('a wrong current password is shown on its field and can be corrected', async () => {
        api.post.mockRejectedValueOnce({
            response: { status: 400, data: { errors: { currentPassword: 'La contraseña actual no es correcta.' } } },
        });
        await openForm();
        fill();
        save();

        expect(await screen.findByText('La contraseña actual no es correcta.')).toBeInTheDocument();
        type('Contraseña actual', 'Otra1234');
        expect(screen.getByRole('button', { name: 'Guardar' })).toBeEnabled();
    });

    test.each(['Contraseña actual', 'Contraseña nueva', 'Repetir contraseña nueva'])('the eye shows and hides only "%s"', async (label) => {
        await openForm();
        const visible = () => ['Contraseña actual', 'Contraseña nueva', 'Repetir contraseña nueva']
            .filter((name) => screen.getByLabelText(name).type === 'text');
        expect(visible()).toEqual([]);
        fireEvent.click(screen.getByRole('button', { name: `Mostrar ${label.toLowerCase()}` }));
        expect(visible()).toEqual([label]);
        fireEvent.click(screen.getByRole('button', { name: `Ocultar ${label.toLowerCase()}` }));
        expect(visible()).toEqual([]);
        expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    });
});
