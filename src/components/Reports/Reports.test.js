import React from 'react';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import Reports from './Reports';
import { AuthContext } from '../../context/AuthContext';
import { ConfirmProvider } from '../../context/ConfirmContext';
import api from '../../api/api';

jest.mock('../../api/api', () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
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
        <AuthContext.Provider value={{ isAdmin, currentUser: { id: 42 } }}>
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
