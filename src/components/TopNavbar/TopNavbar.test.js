import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TopNavbar from './TopNavbar';
import { AuthContext } from '../../context/AuthContext';

jest.mock('../../api/api', () => ({ __esModule: true, default: {} }));
jest.mock('../Notifications/Notifications', () => () => null);

const renderAt = (path, isAdmin = true) => render(
    <MemoryRouter initialEntries={[path]}>
        <AuthContext.Provider value={{ isAdmin, logout: jest.fn() }}>
            <TopNavbar />
        </AuthContext.Provider>
    </MemoryRouter>
);
const adminLink = () => screen.queryByRole('link', { name: 'Panel de administración' });

test('marks the admin icon only on the admin panel', () => {
    const { unmount } = renderAt('/admin');
    expect(adminLink()).toHaveClass('nav-icon-button', 'active');
    expect(adminLink()).toHaveAttribute('aria-current', 'page');
    unmount();

    renderAt('/patients');
    expect(adminLink()).not.toHaveClass('active');
    expect(adminLink()).not.toHaveAttribute('aria-current');
});

test('therapists do not see the admin icon', () => {
    renderAt('/', false);
    expect(adminLink()).not.toBeInTheDocument();
});
