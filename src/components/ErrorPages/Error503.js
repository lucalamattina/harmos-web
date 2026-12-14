import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaTools, FaHome, FaRedo } from 'react-icons/fa';
import StatusPage from './StatusPage';

const Error503 = () => {
    const navigate = useNavigate();
    const [isRetrying, setIsRetrying] = useState(false);

    const handleRetry = () => {
        setIsRetrying(true);
        setTimeout(() => window.location.reload(), 2000);
    };

    return (
        <StatusPage
            icon={FaTools}
            title="Servicio no disponible"
            message="El sistema está fuera de línea por mantenimiento o alta demanda. Revisá tu conexión y probá de nuevo en unos minutos."
            actions={[
                { label: isRetrying ? 'Reintentando...' : 'Reintentar', icon: FaRedo, onClick: handleRetry, disabled: isRetrying },
                { label: 'Volver al inicio', icon: FaHome, onClick: () => navigate('/') },
            ]}
        />
    );
};

export default Error503;
