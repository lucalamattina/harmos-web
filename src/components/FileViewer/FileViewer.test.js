import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import FileViewer from './FileViewer';

describe('FileViewer error', () => {
    test('shows the message of a parsed API error instead of crashing', () => {
        // parseApiError returns { fieldErrors, message, status }; rendering it raw used to
        // throw "Objects are not valid as a React child" and take down the whole page.
        const parsed = { fieldErrors: {}, message: 'No tenés acceso a este reporte', status: 403 };

        render(<FileViewer show onHide={() => {}} fileData={null} isLoading={false} error={parsed} />);

        expect(screen.getByText('No tenés acceso a este reporte')).toBeInTheDocument();
    });

    test('still shows a plain string error', () => {
        render(<FileViewer show onHide={() => {}} fileData={null} isLoading={false} error="El archivo no existe" />);

        expect(screen.getByText('El archivo no existe')).toBeInTheDocument();
    });
});

test('the close button has a name', () => {
    const onHide = jest.fn();
    render(<FileViewer show onHide={onHide} fileData={null} isLoading={false} error="El archivo no existe" />);

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(onHide).toHaveBeenCalledTimes(1);
});
