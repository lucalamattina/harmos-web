import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import SingleAnnouncement from './SingleAnnouncement';
import { AuthContext } from '../../context/AuthContext';
import api from '../../api/api';

jest.mock('../../api/api', () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

const announcement = {
    id: 1, title: 'Reunión de equipo', content: 'Nos vemos el jueves.', date: '2026-12-10T18:00:00', createdByUserId: 1,
    specialties: [{ id: 10, name: 'Psicología' }],
    images: Array.from({ length: 5 }, (_, i) => `https://img/${i}.png`),
    files: [{ url: 'https://files/a.pdf', filename: 'programa.pdf' }, 'https://files/viejo.pdf'],
};

let current;
let authorFails;

const renderPage = () => render(
    <MemoryRouter initialEntries={['/announcements/1']}>
        <AuthContext.Provider value={{ isAdmin: false, currentUser: { id: 1 } }}>
            <Routes>
                <Route path="/announcements/:id" element={<SingleAnnouncement />} />
                <Route path="/" element={<p>Inicio</p>} />
            </Routes>
        </AuthContext.Provider>
    </MemoryRouter>
);

beforeEach(() => {
    jest.clearAllMocks();
    current = async () => ({ data: announcement });
    authorFails = false;
    jest.spyOn(console, 'error').mockImplementation(() => {});
    api.get.mockImplementation(async (url) => {
        if (url === '/api/announcements/1') return current();
        if (url === '/api/users/1' && !authorFails) return { data: { name: 'Ana Paz' } };
        throw new Error(`unexpected ${url}`);
    });
});

afterEach(() => console.error.mockRestore());

describe('SingleAnnouncement', () => {
    test('shows the announcement with up to 3 images and every file', async () => {
        renderPage();
        expect(await screen.findByRole('heading', { name: 'Reunión de equipo' })).toBeInTheDocument();
        expect(screen.getByText('Ana Paz')).toBeInTheDocument();
        expect(screen.getByText('Psicología')).toBeInTheDocument();
        expect(screen.getByText(/10 de diciembre de 2026/)).toBeInTheDocument();
        expect(screen.getAllByRole('img')).toHaveLength(3);
        expect(screen.getByText('+2 más')).toBeInTheDocument();
        expect(screen.getByText('programa.pdf')).toBeInTheDocument();
        expect(screen.getByText('https://files/viejo.pdf')).toBeInTheDocument();
    });

    test('without attachments or specialties', async () => {
        current = async () => ({ data: { ...announcement, specialties: [], images: [], files: [] } });
        renderPage();
        expect(await screen.findByText('Todas las especialidades')).toBeInTheDocument();
        expect(screen.queryByText('Imágenes adjuntas:')).not.toBeInTheDocument();
        expect(screen.queryByText('Archivos adjuntos:')).not.toBeInTheDocument();
    });

    test.each([
        ['"Ver completo"', () => screen.getByRole('button', { name: 'Ver completo' })],
        ['an image', () => screen.getByAltText('Imagen 1')],
        ['the rest of the images', () => screen.getByText('+2 más')],
        ['a file', () => screen.getAllByRole('button', { name: 'Ver' })[0]],
    ])('%s opens the full detail', async (_, target) => {
        renderPage();
        await screen.findByRole('heading', { name: 'Reunión de equipo' });
        fireEvent.click(target());
        const detail = await screen.findByRole('dialog');
        expect(within(detail).getByText('Imágenes (5)')).toBeInTheDocument();
        expect(within(detail).getByText('viejo.pdf')).toBeInTheDocument();
        fireEvent.click(within(detail).getByRole('button', { name: 'Cerrar' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    test('an unknown author does not block the announcement', async () => {
        authorFails = true;
        renderPage();
        expect(await screen.findByText('Autor desconocido')).toBeInTheDocument();
        expect(screen.getByText('Nos vemos el jueves.')).toBeInTheDocument();
    });

    test.each([
        [404, 'Anuncio no encontrado'],
        [401, 'No tenés permisos para ver este anuncio'],
        [500, 'Probá de nuevo en unos minutos.'],
    ])('a %i error explains it and goes back to the board', async (status, message) => {
        current = () => Promise.reject({ response: { status } });
        renderPage();
        expect(await screen.findByText(message)).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: /Volver a anuncios/ }));
        expect(screen.getByText('Inicio')).toBeInTheDocument();
    });

    test('"Volver" goes back to the board', async () => {
        renderPage();
        fireEvent.click(await screen.findByRole('button', { name: 'Volver' }));
        expect(screen.getByText('Inicio')).toBeInTheDocument();
    });
});
