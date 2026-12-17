import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LogInCenter from './LogInCenter';
import { AuthContext } from '../../context/AuthContext';
import { loginUser } from '../../api/api';

jest.mock('../../api/api', () => ({ __esModule: true, default: {}, loginUser: jest.fn() }));

const EMAIL_ERROR = 'Ingresá un correo electrónico válido.';
const PASSWORD_ERROR = 'La contraseña es obligatoria.';

const login = jest.fn();
const email = () => screen.getByPlaceholderText('Correo electrónico');
const password = () => screen.getByPlaceholderText('Contraseña');
const type = (input, value) => fireEvent.change(input, { target: { value } });
const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

beforeEach(() => {
    jest.clearAllMocks();
    render(
        <MemoryRouter>
            <AuthContext.Provider value={{ login }}>
                <LogInCenter />
            </AuthContext.Provider>
        </MemoryRouter>
    );
});

test('an empty form shows both errors and does not log in', () => {
    submit();
    expect(screen.getByText(EMAIL_ERROR)).toBeInTheDocument();
    expect(screen.getByText(PASSWORD_ERROR)).toBeInTheDocument();
    expect(email()).toHaveClass('error-input');
    expect(password()).toHaveClass('error-input');
    expect(loginUser).not.toHaveBeenCalled();
});

test('each field is checked when leaving it, and the error goes away once it is fixed', () => {
    type(email(), 'ana@');
    expect(screen.queryByText(EMAIL_ERROR)).not.toBeInTheDocument();
    fireEvent.blur(email());
    expect(screen.getByText(EMAIL_ERROR)).toBeInTheDocument();
    type(email(), 'ana@harmos.example.com');
    expect(screen.queryByText(EMAIL_ERROR)).not.toBeInTheDocument();
    expect(email()).not.toHaveClass('error-input');

    fireEvent.blur(password());
    expect(screen.getByText(PASSWORD_ERROR)).toBeInTheDocument();
    type(password(), 'x');
    expect(screen.queryByText(PASSWORD_ERROR)).not.toBeInTheDocument();
});

test('logs in with what was typed', async () => {
    loginUser.mockResolvedValue({ token: 'abc' });
    type(email(), 'ana@harmos.example.com');
    type(password(), 'secreta');
    submit();
    await waitFor(() => expect(login).toHaveBeenCalledWith('abc', undefined));
    expect(loginUser).toHaveBeenCalledWith('ana@harmos.example.com', 'secreta');
});

test.each([
    [{ response: { status: 401 } }, 'Usuario o contraseña incorrecta'],
    [new Error('Network Error'), 'No se pudo iniciar sesión. Probá de nuevo en unos minutos.'],
])('a failed login says why', async (error, message) => {
    loginUser.mockRejectedValue(error);
    type(email(), 'ana@harmos.example.com');
    type(password(), 'mala');
    submit();
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
});
