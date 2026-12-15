import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import axios from 'axios';
import api from './api/api';
import LogIn from './components/LogIn/LogIn';
import PrivateRoute from './components/PrivateRoute/PrivateRoute';
import { AuthContext, AuthProvider } from './context/AuthContext';

jest.mock('axios', () => {
    const handlers = {};
    const send = jest.fn();
    const request = (method) => (url, body) =>
        send(method, url, body).then(handlers.onResponse, handlers.onError);
    const instance = {
        get: request('GET'),
        post: request('POST'),
        interceptors: {
            request: { use: () => {} },
            response: { use: (onResponse, onError) => Object.assign(handlers, { onResponse, onError }) },
        },
    };
    return { __esModule: true, default: { create: () => instance, send } };
});

const user = { id: 1, name: 'Sofía Bianchi', roles: ['DOCTOR'] };
const httpError = (status) => Object.assign(new Error(`Request failed with status code ${status}`), { response: { status, data: '' } });
const networkError = new Error('Network Error');

let answerMe;
beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.clear();
    answerMe = () => Promise.resolve({ data: user });
    axios.send.mockReset();
    axios.send.mockImplementation((method, url) => {
        if (url === '/api/users/me') return answerMe();
        if (url === '/api/authenticate') return Promise.resolve({ data: { token: 'new-token' } });
        return Promise.reject(httpError(404));
    });
});
afterEach(() => console.error.mockRestore());

const Page = () => {
    const { pathname, search, hash } = useLocation();
    const { logout } = React.useContext(AuthContext);
    return (
        <>
            <p>Page {pathname + search + hash}</p>
            <Link to="/patients">Pacientes</Link>
            <button onClick={logout}>Salir</button>
        </>
    );
};

const openApp = (url) => render(
    <MemoryRouter initialEntries={[url]}>
        <AuthProvider>
            <Routes>
                <Route path="/login" element={<LogIn />} />
                <Route path="/reset-password" element={<p>Reset password</p>} />
                <Route element={<PrivateRoute />}>
                    <Route path="*" element={<Page />} />
                </Route>
            </Routes>
        </AuthProvider>
    </MemoryRouter>
);

const logIn = async () => {
    fireEvent.change(await screen.findByPlaceholderText('Correo electrónico'), { target: { value: 'sofia@harmos.example.com' } });
    fireEvent.change(screen.getByPlaceholderText('Contraseña'), { target: { value: 'password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
};

describe('when the API fails while checking the session', () => {
    beforeEach(() => localStorage.setItem('token', 'stored-token'));

    test.each([
        ['a 503', httpError(503)],
        ['a 500', httpError(500)],
        ['no connection', networkError],
    ])('%s keeps the session and "Reintentar" opens the same page', async (_, error) => {
        answerMe = () => Promise.reject(error);
        openApp('/schedule');
        const retry = await screen.findByRole('button', { name: 'Reintentar' });
        expect(localStorage.getItem('token')).toBe('stored-token');
        expect(screen.queryByPlaceholderText('Contraseña')).not.toBeInTheDocument();

        answerMe = () => Promise.resolve({ data: user });
        fireEvent.click(retry);
        expect(await screen.findByText('Page /schedule')).toBeInTheDocument();
    });

    test('a retry that fails keeps the error and allows another one', async () => {
        answerMe = () => Promise.reject(httpError(503));
        openApp('/schedule');
        fireEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
        expect(screen.getByRole('button', { name: 'Reintentando...' })).toBeDisabled();
        expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeEnabled();
        expect(localStorage.getItem('token')).toBe('stored-token');
    });

    test('"Cerrar sesión" goes to the login', async () => {
        answerMe = () => Promise.reject(httpError(500));
        openApp('/schedule');
        fireEvent.click(await screen.findByRole('button', { name: 'Cerrar sesión' }));
        expect(await screen.findByPlaceholderText('Contraseña')).toBeInTheDocument();
        expect(localStorage.getItem('token')).toBeNull();
    });

    test('moving to another page keeps the session', async () => {
        openApp('/schedule');
        await screen.findByText('Page /schedule');
        answerMe = () => Promise.reject(httpError(503));
        fireEvent.click(screen.getByRole('link', { name: 'Pacientes' }));
        expect(await screen.findByText('Page /patients')).toBeInTheDocument();
        await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
        expect(screen.getByText('Page /patients')).toBeInTheDocument();
        expect(localStorage.getItem('token')).toBe('stored-token');
    });

    test('a 401 still closes the session', async () => {
        answerMe = () => Promise.reject(httpError(401));
        openApp('/schedule');
        expect(await screen.findByPlaceholderText('Contraseña')).toBeInTheDocument();
        expect(localStorage.getItem('token')).toBeNull();
    });
});

describe('after logging in', () => {
    test('opens the page of the link', async () => {
        openApp('/announcements/7?from=mail#files');
        await logIn();
        expect(await screen.findByText('Page /announcements/7?from=mail#files')).toBeInTheDocument();
    });

    test('opens the page of the link when the stored session had expired', async () => {
        localStorage.setItem('token', 'expired-token');
        answerMe = () => Promise.reject(httpError(401));
        openApp('/announcements/7');
        await screen.findByPlaceholderText('Contraseña');
        answerMe = () => Promise.resolve({ data: user });
        await logIn();
        expect(await screen.findByText('Page /announcements/7')).toBeInTheDocument();
    });

    test('returns to the page where the session expired', async () => {
        localStorage.setItem('token', 'stored-token');
        openApp('/reports');
        await screen.findByText('Page /reports');
        axios.send.mockImplementationOnce(() => Promise.reject(httpError(401)));
        await act(async () => { await api.get('/api/reports/all').catch(() => {}); });
        await logIn();
        expect(await screen.findByText('Page /reports')).toBeInTheDocument();
    });

    test.each([
        ['from the login', async () => openApp('/login')],
        ['after logging out', async () => {
            localStorage.setItem('token', 'stored-token');
            openApp('/reports');
            fireEvent.click(await screen.findByRole('button', { name: 'Salir' }));
        }],
    ])('%s opens the home page', async (_, arrive) => {
        await arrive();
        await logIn();
        expect(await screen.findByText('Page /')).toBeInTheDocument();
    });

    test('an API that is down is explained in Spanish', async () => {
        openApp('/login');
        axios.send.mockImplementation(() => Promise.reject(networkError));
        await logIn();
        expect(await screen.findByText('No se pudo iniciar sesión. Probá de nuevo en unos minutos.')).toBeInTheDocument();
    });
});

test('an expired session does not block the link to change the password', async () => {
    localStorage.setItem('token', 'expired-token');
    answerMe = () => Promise.reject(httpError(401));
    openApp('/reset-password?token=abc');
    expect(await screen.findByText('Reset password')).toBeInTheDocument();
    await waitFor(() => expect(localStorage.getItem('token')).toBeNull());
    expect(screen.getByText('Reset password')).toBeInTheDocument();
});
