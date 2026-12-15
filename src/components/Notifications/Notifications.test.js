import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import Notifications from './Notifications';
import api from '../../api/api';

jest.mock('../../api/api', () => ({
    __esModule: true,
    default: { get: jest.fn(), patch: jest.fn() },
}));
jest.mock('../../hooks/usePeriodicSync', () => ({ usePeriodicSync: () => ({ syncNow: () => {} }) }));

const announcement = {
    id: 7, title: 'Reunión de equipo', content: 'Nos vemos el jueves.', date: '2026-12-10T18:00:00', createdByUserId: 1,
    specialties: [{ id: 10, name: 'Psicología' }], images: ['https://img/0.png'], files: [],
};
const notifications = [
    { id: 1, message: 'Nuevo anuncio', date: '2026-12-10T18:00:00', read: false, announcementId: 7 },
    { id: 3, message: 'Otro anuncio', date: '2026-12-10T18:00:00', read: true, announcementId: 8 },
    { id: 2, message: 'Sesión cancelada', date: '2026-12-10T18:00:00', read: false },
];

const openMenu = async () => {
    render(<Notifications />);
    await screen.findByText('2');
    fireEvent.click(screen.getByRole('button'));
};

beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    api.patch.mockResolvedValue({ data: {} });
    api.get.mockImplementation(async (url) => {
        if (url.startsWith('/api/notifications')) return { data: notifications };
        if (url === '/api/announcements/7') return { data: announcement };
        if (url === '/api/announcements/8') return { data: { ...announcement, id: 8, title: 'Cambio de horario', images: [] } };
        if (url === '/api/users/1') return { data: { name: 'Ana Paz' } };
        throw new Error(`unexpected ${url}`);
    });
});

afterEach(() => console.error.mockRestore());

describe('Notifications', () => {
    test('shows no announcement until a notification is clicked', async () => {
        await openMenu();
        expect(screen.getByText('Nuevo anuncio')).toBeInTheDocument();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    test('opens the announcement of the notification and marks it as read', async () => {
        await openMenu();
        fireEvent.click(screen.getByText('Nuevo anuncio'));

        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('Reunión de equipo')).toBeInTheDocument();
        expect(within(dialog).getByText('Ana Paz')).toBeInTheDocument();
        expect(within(dialog).getByText('Psicología')).toBeInTheDocument();
        expect(within(dialog).getByAltText('Imagen 1')).toHaveAttribute('src', 'https://img/0.png');
        expect(api.patch).toHaveBeenCalledWith('/api/notifications/1/read');

        fireEvent.click(within(dialog).getByRole('button', { name: 'Cerrar' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    test('opens another announcement after closing the first one', async () => {
        await openMenu();
        fireEvent.click(screen.getByText('Nuevo anuncio'));
        fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cerrar' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

        fireEvent.click(screen.getByRole('button', { name: '1' }));
        fireEvent.click(screen.getByText('Otro anuncio'));
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('Cambio de horario')).toBeInTheDocument();
        expect(within(dialog).queryByText('Reunión de equipo')).not.toBeInTheDocument();
        expect(within(dialog).queryByAltText(/^Imagen/)).not.toBeInTheDocument();
    });

    test('the image viewer shows the images of the announcement that is open', async () => {
        const previous = api.get.getMockImplementation();
        api.get.mockImplementation(async (url) => {
            if (url === '/api/announcements/7/files') return { data: { images: [{ url: 'https://img/0-full.png' }], files: [] } };
            if (url === '/api/announcements/8/files') return { data: { images: [{ url: 'https://img/8-full.png' }], files: [] } };
            if (url === '/api/announcements/8') return { data: { ...announcement, id: 8, title: 'Cambio de horario', images: ['https://img/8.png'] } };
            return previous(url);
        });
        const openImage = async () => {
            fireEvent.click(within(await screen.findByRole('dialog')).getByAltText('Imagen 1'));
            await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(2));
            return within(screen.getAllByRole('dialog')[1]).getByAltText('Imagen 1');
        };

        await openMenu();
        fireEvent.click(screen.getByText('Nuevo anuncio'));
        expect(await openImage()).toHaveAttribute('src', 'https://img/0.png');
        fireEvent.click(within(screen.getAllByRole('dialog')[1]).getAllByRole('button')[0]);
        await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(1));
        fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cerrar' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

        fireEvent.click(screen.getByRole('button', { name: '1' }));
        fireEvent.click(screen.getByText('Otro anuncio'));
        await screen.findByText('Cambio de horario');
        expect(await openImage()).toHaveAttribute('src', 'https://img/8.png');
    });

    test('clicking a notification that was already read keeps the unread count', async () => {
        await openMenu();
        fireEvent.click(screen.getByText('Otro anuncio'));
        await screen.findByText('Cambio de horario');
        expect(screen.getByText('2')).toBeInTheDocument();
        expect(api.patch).not.toHaveBeenCalled();
    });

    test('a notification without announcement is only marked as read', async () => {
        await openMenu();
        fireEvent.click(screen.getByText('Sesión cancelada'));
        expect(await screen.findByText('1')).toBeInTheDocument();
        expect(api.patch).toHaveBeenCalledWith('/api/notifications/2/read');
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
});
