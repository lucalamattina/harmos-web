import React from 'react';
import { Alert, Button } from 'react-bootstrap';

const ScheduleLoadError = ({ message, isLoading, onRetry }) => (
    <Alert variant="danger" className="text-center mb-0">
        <p>{message}</p>
        <Button variant="outline-danger" onClick={onRetry} disabled={isLoading}>
            {isLoading ? 'Reintentando...' : 'Reintentar'}
        </Button>
    </Alert>
);

export default ScheduleLoadError;
