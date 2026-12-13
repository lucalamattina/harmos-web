import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Scheduler from './Scheduler';
import { AuthContext } from '../../context/AuthContext';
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
            <Scheduler />
        </AuthContext.Provider>
    );
    await screen.findByRole('button', { name: 'Limpiar Filtros' });
    await waitFor(() => expect(document.querySelector('.collapse.show')).not.toBeNull());
    await waitFor(() => expect(getSchedules).toHaveBeenCalled());
};

const lastParams = () => getSchedules.mock.calls.at(-1)[0];

beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
    getSchedules.mockResolvedValue([]);
});

afterEach(() => {
    console.log.mockRestore();
    console.error.mockRestore();
});

describe('Scheduler – my schedules shortcut', () => {
    test.each([false, true])('starts filtered by the current user (isAdmin=%s)', async (isAdmin) => {
        await renderAs({ isAdmin });

        expect(lastParams()).toEqual({ doctorId: 99 });
        expect(screen.getByText('Sofía Bianchi (vos)')).toBeInTheDocument();
        expect(screen.queryByPlaceholderText('Buscar por nombre de terapeuta...')).not.toBeInTheDocument();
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

    test('"Limpiar Filtros" also removes the shortcut', async () => {
        await renderAs();

        fireEvent.click(screen.getByRole('button', { name: 'Limpiar Filtros' }));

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
