import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { FaRedo, FaSignOutAlt, FaTools } from 'react-icons/fa';
import StatusPage from './StatusPage';

const ConnectionError = ({ onRetry, onLogout }) => {
    const [isRetrying, setIsRetrying] = useState(false);

    const handleRetry = async () => {
        setIsRetrying(true);
        await onRetry();
        setIsRetrying(false);
    };

    return (
        <StatusPage
            icon={FaTools}
            title="No pudimos conectarnos"
            message="Harmos no está respondiendo. Tu sesión sigue abierta: probá de nuevo en unos segundos."
            actions={[
                { label: isRetrying ? 'Reintentando...' : 'Reintentar', icon: FaRedo, onClick: handleRetry, disabled: isRetrying },
                { label: 'Cerrar sesión', icon: FaSignOutAlt, onClick: onLogout },
            ]}
        />
    );
};

ConnectionError.propTypes = {
    onRetry: PropTypes.func.isRequired,
    onLogout: PropTypes.func.isRequired,
};

export default ConnectionError;
