import React from 'react';
import { FaLock } from 'react-icons/fa';
import StatusPage from './StatusPage';

const Forbidden = () => (
    <StatusPage
        icon={FaLock}
        title="No tenés acceso a esta página"
        message="Esta sección es solo para administradores. Si necesitás entrar, pedíselo a la administración."
    />
);

export default Forbidden;
