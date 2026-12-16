import React from 'react';
import { Container, Spinner } from 'react-bootstrap';

const PageLoader = () => (
    <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '200px' }}>
        <Spinner animation="border" role="status" style={{ color: 'var(--harmos-primary)' }}>
            <span className="visually-hidden">Cargando...</span>
        </Spinner>
    </Container>
);

export default PageLoader;
