import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaExclamationCircle, FaHome, FaRedo } from 'react-icons/fa';
import StatusPage from './StatusPage';

const Error500 = () => {
    const navigate = useNavigate();

    return (
        <StatusPage
            icon={FaExclamationCircle}
            title="Algo salió mal"
            message="Hubo un error inesperado en el servidor. Recargá la página o probá de nuevo en unos minutos."
            actions={[
                { label: 'Recargar página', icon: FaRedo, onClick: () => window.location.reload() },
                { label: 'Volver al inicio', icon: FaHome, onClick: () => navigate('/') },
            ]}
        />
    );
};

export default Error500;
