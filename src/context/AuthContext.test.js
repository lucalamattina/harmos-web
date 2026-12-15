import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from './AuthContext';

jest.mock('../api/api', () => ({ __esModule: true, default: { get: jest.fn() } }));

test('opening the app deletes the schedule errors stored by older versions', async () => {
    localStorage.setItem('scheduler_errors', JSON.stringify([{ patient: 'Juan Gómez' }]));
    render(<MemoryRouter><AuthProvider><p>App content</p></AuthProvider></MemoryRouter>);
    expect(await screen.findByText('App content')).toBeInTheDocument();
    expect(localStorage.getItem('scheduler_errors')).toBeNull();
});
