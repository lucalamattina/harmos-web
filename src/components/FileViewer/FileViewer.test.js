import React from 'react';
import { render, screen } from '@testing-library/react';
import FileViewer from './FileViewer';

describe('FileViewer error', () => {
    test('shows the message of a parsed API error instead of crashing', () => {
        // parseApiError returns { fieldErrors, message, status }; rendering it raw used to
        // throw "Objects are not valid as a React child" and take down the whole page.
        const parsed = { fieldErrors: {}, message: 'No tienes acceso a este reporte', status: 403 };

        render(<FileViewer show onHide={() => {}} fileData={null} isLoading={false} error={parsed} />);

        expect(screen.getByText('No tienes acceso a este reporte')).toBeInTheDocument();
    });

    test('still shows a plain string error', () => {
        render(<FileViewer show onHide={() => {}} fileData={null} isLoading={false} error="El archivo no existe" />);

        expect(screen.getByText('El archivo no existe')).toBeInTheDocument();
    });
});
