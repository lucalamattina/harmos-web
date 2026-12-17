import React, { useState } from 'react';
import { Form, Button, Alert } from 'react-bootstrap';
import { requestPasswordReset } from '../../api/api';
import { parseApiError } from '../../utils/apiErrors';
import './ForgotPassword.css';
import { Link } from 'react-router-dom';
import logo from '../../resources/images/harmos-logo-icon.png';

// The backend always answers 200 whether or not the email is registered, to avoid
// user enumeration, so the same generic message is always shown.
const GENERIC_SUCCESS_MESSAGE =
    'Si el correo está registrado, recibirás instrucciones para restablecer tu contraseña en breve.';

const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [emailValid, setEmailValid] = useState(true);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        setMessage('');

        try {
            await requestPasswordReset(email);
            setMessage(GENERIC_SUCCESS_MESSAGE);
            setEmail('');
        } catch (err) {
            if (err && err.response) {
                // The only expected non-2xx response is 400 (malformed payload).
                const { message: parsedMessage } = parseApiError(
                    err,
                    'Datos inválidos. Revisá el formato del email.'
                );
                setError(parsedMessage);
            } else {
                setError('Error de conexión. Intentá de nuevo.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleEmailChange = (e) => {
        const value = e.target.value;
        setEmail(value);
        // Same email validation as the backend.
        setEmailValid(/^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value));
    };

    return (
        <div className="forgot-password-container">
            <div className="forgot-password-form">
                <div className="text-center mb-3">
                    <img src={logo} alt="Logo de Harmos" width={90} height={89} style={{ marginBottom: 10 }} />
                </div>
                <h2>Recuperar contraseña</h2>
                <p>Ingresá tu correo electrónico y te vamos a mandar instrucciones para restablecer tu contraseña.</p>
                
                <Form onSubmit={handleSubmit}>
                    <Form.Group className="mb-3">
                        <Form.Label htmlFor="forgot-email">Correo electrónico</Form.Label>
                        <Form.Control
                            id="forgot-email"
                            type="email"
                            autoComplete="email"
                            placeholder="tu@email.com"
                            value={email}
                            onChange={handleEmailChange}
                            isInvalid={!emailValid && email.length > 0}
                            required
                            aria-required="true"
                            aria-describedby={!emailValid && email.length > 0 ? 'forgot-email-error' : undefined}
                            aria-invalid={!emailValid && email.length > 0}
                        />
                        <Form.Control.Feedback id="forgot-email-error" type="invalid">
                            Ingresá un correo electrónico válido.
                        </Form.Control.Feedback>
                    </Form.Group>

                    <div aria-live="polite" aria-atomic="true">
                        {message && <Alert variant="success" role="status">{message}</Alert>}
                        {error && <Alert variant="danger" role="alert">{error}</Alert>}
                    </div>

                    <Button 
                        variant="primary" 
                        type="submit" 
                        disabled={isLoading || !emailValid || !email}
                        className="w-100"
                    >
                        {isLoading ? 'Enviando...' : 'Enviar instrucciones'}
                    </Button>
                </Form>
                <div className="mt-3 text-center">
                    <Link to="/login">Volver al inicio de sesión</Link>
                </div>
            </div>
        </div>
    );
};

export default ForgotPassword; 