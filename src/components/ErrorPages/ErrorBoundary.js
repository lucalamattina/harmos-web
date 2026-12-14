import React from 'react';
import { FaHome, FaBug, FaRedo } from 'react-icons/fa';
import StatusPage from './StatusPage';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { 
            hasError: false, 
            error: null, 
            errorInfo: null 
        };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        console.error('ErrorBoundary capturó un error:', error, errorInfo);
        
        this.setState({
            error: error,
            errorInfo: errorInfo
        });

    }

    handleReload = () => {
        window.location.reload();
    };

    handleGoHome = () => {
        window.location.href = '/';
    };

    handleReportError = () => {
        const errorReport = {
            error: this.state.error?.toString(),
            stack: this.state.error?.stack,
            componentStack: this.state.errorInfo?.componentStack,
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent,
            url: window.location.href
        };

        navigator.clipboard.writeText(JSON.stringify(errorReport, null, 2))
            .then(() => alert('Información del error copiada al portapapeles'))
            .catch(() => alert('Error al copiar. Revisá la consola para más detalles.'));
    };

    render() {
        if (this.state.hasError) {
            return (
                <StatusPage
                    icon={FaBug}
                    title="Algo salió mal"
                    message="Hubo un error inesperado en la aplicación. Recargá la página o volvé al inicio."
                    actions={[
                        { label: 'Recargar página', icon: FaRedo, onClick: this.handleReload },
                        { label: 'Volver al inicio', icon: FaHome, onClick: this.handleGoHome },
                        { label: 'Copiar detalles del error', icon: FaBug, onClick: this.handleReportError },
                    ]}
                >
                    {process.env.NODE_ENV === 'development' && (
                        <pre className="text-start small mb-4" style={{ whiteSpace: 'pre-wrap' }}>
                            {this.state.error && this.state.error.stack}
                        </pre>
                    )}
                </StatusPage>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
