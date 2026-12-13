import React from 'react';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import Reports from './Reports';
import { AuthContext } from '../../context/AuthContext';
import api from '../../api/api';

jest.mock('../../api/api', () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

const fakeJwt = (payload) => `x.${btoa(JSON.stringify(payload))}.y`;

const renderAs = (isAdmin) =>
    render(
        <AuthContext.Provider value={{ isAdmin, currentUser: { id: 42 } }}>
            <Reports />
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
    localStorage.clear();
    console.error.mockRestore();
    console.log.mockRestore();
});

test('DOCTOR: patient pickers load only the doctor\'s own patients', async () => {
    renderAs(false);
    const params = await patientListParams();
    expect(params.get('doctorId')).toBe('42');
});

test('ADMINISTRATOR: patient pickers load all patients (no doctorId)', async () => {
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
                <Reports />
            </AuthContext.Provider>
        );
    };

    const newReportButton = () => screen.findByRole('button', { name: /Nuevo Informe/ });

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
