import React from 'react';
import { Alert, Button, Container } from 'react-bootstrap';

const SchedulerErrorScreen = ({ details, onRetry, onClose }) => (
    <Container className="d-flex flex-column justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <Alert variant="danger" className="text-center w-100">
            <Alert.Heading>🚨 Error detectado</Alert.Heading>
            <p><strong>Tipo:</strong> {details.type}</p>
            <p><strong>Mensaje:</strong> {details.message}</p>
            <p><strong>Operación:</strong> {details.lastOperation}</p>
            <p><strong>Timestamp:</strong> {details.timestamp?.toLocaleString()}</p>
            <p><strong>Intentos:</strong> {details.retryCount}/3</p>
            <hr />
            <div className="d-flex gap-2 justify-content-center">
                {details.canRetry && (
                    <Button variant="warning" onClick={onRetry}>
                        🔄 Reintentar ({3 - details.retryCount} intentos restantes)
                    </Button>
                )}
                <Button variant="outline-secondary" onClick={onClose}>
                    Cerrar error
                </Button>
            </div>
        </Alert>
    </Container>
);

export default SchedulerErrorScreen;
