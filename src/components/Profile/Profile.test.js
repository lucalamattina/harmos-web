import React from 'react';
import { render, screen } from '@testing-library/react';
import Profile from './Profile';
import api from '../../api/api';
import { AuthContext } from '../../context/AuthContext';

jest.mock('../../api/api', () => ({
    __esModule: true,
    default: { get: jest.fn() },
}));

// Minimal unsigned JWT whose payload carries `sub`.
const fakeJwt = (payload) => `x.${btoa(JSON.stringify(payload))}.y`;

beforeEach(() => {
    jest.clearAllMocks();
    localStorage.setItem('token', fakeJwt({ sub: '42', roles: ['DOCTOR'] }));
    api.get.mockImplementation((url) => {
        if (url === '/api/users/42') return Promise.resolve({ data: { name: 'Dra. Pérez', email: 'p@example.com' } });
        if (url.startsWith('/api/patients?')) {
            return Promise.resolve({ data: { content: [{ id: 1, firstName: 'Ana', lastName: 'García', status: 'ACTIVE' }] } });
        }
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

test('"Mis Pacientes" requests only the current user\'s patients by doctorId', async () => {
    renderProfile();

    expect(await screen.findByText('Ana García')).toBeInTheDocument();

    const patientCalls = api.get.mock.calls.map(([url]) => url).filter((url) => url.startsWith('/api/patients'));
    expect(patientCalls).toHaveLength(1);
    const params = new URLSearchParams(patientCalls[0].split('?')[1]);
    expect(params.get('doctorId')).toBe('42');
    expect(params.has('doctor')).toBe(false);
});

test('shows profile data as text, without the nonexistent institution field', async () => {
    renderProfile();

    expect(await screen.findByText('Dra. Pérez')).toBeInTheDocument();
    expect(screen.queryByText(/Institución/)).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByText('Sin especialidad asignada')).toBeInTheDocument();
});

test('admin profile hides "Mis Pacientes" and the specialty, and does not fetch patients', async () => {
    renderProfile(true);

    expect(await screen.findByText('Dra. Pérez')).toBeInTheDocument();
    expect(screen.queryByText('Mis Pacientes')).not.toBeInTheDocument();
    expect(screen.queryByText('Especialidad')).not.toBeInTheDocument();
    expect(api.get.mock.calls.some(([url]) => url.startsWith('/api/patients'))).toBe(false);
});
