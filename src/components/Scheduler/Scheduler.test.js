import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Scheduler from './Scheduler';
import { AuthContext } from '../../context/AuthContext';
import { ConfirmProvider } from '../../context/ConfirmContext';
import { getSchedules } from '../../api/api';

jest.mock('../../api/api', () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
    getSchedules: jest.fn(),
    getUserById: jest.fn(),
    getUsers: jest.fn(),
    getPatients: jest.fn(),
    createSchedule: jest.fn(),
    deleteSchedule: jest.fn(),
    getPatientById: jest.fn(),
}));

const renderAs = async ({ isAdmin = false, currentUser = { id: 99, name: 'Sofía Bianchi' } } = {}) => {
    render(
        <AuthContext.Provider value={{ isAdmin, isAuthenticated: true, currentUser }}>
            <ConfirmProvider>
                <Scheduler />
            </ConfirmProvider>
        </AuthContext.Provider>
    );
    await screen.findByRole('button', { name: 'Limpiar filtros' });
    await waitFor(() => expect(document.querySelector('.collapse.show')).not.toBeNull());
    await waitFor(() => expect(getSchedules).toHaveBeenCalled());
};

const lastParams = () => getSchedules.mock.calls.at(-1)[0];

const schedule = {
    id: 1,
    dayOfWeek: 'TUESDAY',
    hourFrom: 10, minuteFrom: 0, hourTo: 10, minuteTo: 45,
    doctor: { id: 99, firstName: 'Sofía', lastName: 'Bianchi' },
    patient: { id: 5, firstName: 'Juan', lastName: 'Gómez' },
};

beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
    getSchedules.mockResolvedValue([]);
});

afterEach(() => {
    console.log.mockRestore();
    console.error.mockRestore();
});

describe('Scheduler – my schedules shortcut', () => {
    test('a therapist starts filtered by their own schedules', async () => {
        await renderAs({ isAdmin: false });

        expect(lastParams()).toEqual({ doctorId: 99 });
        expect(screen.getByText('Sofía Bianchi (vos)')).toBeInTheDocument();
        expect(screen.queryByPlaceholderText('Buscar por nombre de terapeuta...')).not.toBeInTheDocument();
    });

    test('an admin starts with every schedule and can turn on "Solo los míos"', async () => {
        await renderAs({ isAdmin: true });

        expect(lastParams()).toEqual({});
        expect(screen.queryByText('Sofía Bianchi (vos)')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Solo los míos' }));
        await waitFor(() => expect(lastParams()).toEqual({ doctorId: 99 }));
    });

    test('removing the chip shows everyone and "Solo los míos" brings it back', async () => {
        await renderAs();

        fireEvent.click(screen.getByRole('button', { name: 'Quitar filtro de mis horarios' }));
        await waitFor(() => expect(lastParams()).toEqual({}));
        expect(screen.getByPlaceholderText('Buscar por nombre de terapeuta...')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Solo los míos' }));
        await waitFor(() => expect(lastParams()).toEqual({ doctorId: 99 }));
        expect(screen.getByText('Sofía Bianchi (vos)')).toBeInTheDocument();
    });

    test('"Limpiar filtros" also removes the shortcut', async () => {
        await renderAs();

        fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));

        await waitFor(() => expect(lastParams()).toEqual({}));
        expect(screen.getByRole('button', { name: 'Solo los míos' })).toBeInTheDocument();
    });

    test('without a loaded user there is no shortcut and no doctorId', async () => {
        await renderAs({ currentUser: null });

        expect(lastParams()).toEqual({});
        expect(screen.queryByRole('button', { name: 'Solo los míos' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Quitar filtro de mis horarios' })).not.toBeInTheDocument();
    });
});

describe('Scheduler – card label switch', () => {
    const pressed = (name) => screen.getByRole('button', { name }).getAttribute('aria-pressed');

    beforeEach(() => {
        getSchedules.mockResolvedValue([schedule]);
    });

    test('shows the patient on each card while "Solo los míos" is on', async () => {
        await renderAs();

        expect(await screen.findByText('Juan Gómez')).toBeInTheDocument();
        expect(pressed('Paciente')).toBe('true');
    });

    test('shows the therapist by default once the shortcut is removed', async () => {
        await renderAs();

        fireEvent.click(screen.getByRole('button', { name: 'Quitar filtro de mis horarios' }));

        expect(await screen.findByText('Sofía Bianchi')).toBeInTheDocument();
        expect(pressed('Terapeuta')).toBe('true');
    });

    test('switching to Terapeuta changes the cards and is remembered', async () => {
        await renderAs();
        await screen.findByText('Juan Gómez');

        fireEvent.click(screen.getByRole('button', { name: 'Terapeuta' }));

        expect(await screen.findByText('Sofía Bianchi')).toBeInTheDocument();
        expect(screen.queryByText('Juan Gómez')).not.toBeInTheDocument();
        expect(localStorage.getItem('harmos.scheduleCardLabel')).toBe('doctor');
    });

    test('a remembered choice wins over the default', async () => {
        localStorage.setItem('harmos.scheduleCardLabel', 'doctor');
        await renderAs();

        expect(await screen.findByText('Sofía Bianchi')).toBeInTheDocument();
        expect(pressed('Terapeuta')).toBe('true');
    });
});
