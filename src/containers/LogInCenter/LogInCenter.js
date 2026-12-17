import './LogInCenter.css'
import React, { useState } from 'react';
import logo from "../../resources/images/harmos-logo-icon.png"
import wordmarkLogo from "../../resources/images/harmos-logo-wordmark.jpg"
import { Link, useLocation } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../../context/AuthContext";
import { loginUser } from "../../api/api";
import { useValidatedForm } from "../../hooks/useValidatedForm";
import { apiErrorMessage } from "../../utils/apiErrors";
import { loginValidators } from "../../utils/validators";
import FieldError from "../../components/ValidatedField/FieldError";
import { FaEnvelope, FaLock, FaSpinner, FaEye, FaEyeSlash } from 'react-icons/fa';

const EMPTY_CREDENTIALS = { email: '', password: '' };

const Center = () => {
    const { login } = useContext(AuthContext);
    const location = useLocation();
    
    const { values, validateAll, fieldProps } = useValidatedForm(EMPTY_CREDENTIALS, loginValidators);
    const email = fieldProps('email');
    const password = fieldProps('password');
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        if (!validateAll()) return;

        setIsLoading(true);

        try {
            const data = await loginUser(values.email, values.password);
            if (data && data.token) {
                await login(data.token, location.state?.from);
            } else {
                setError("Usuario o contraseña incorrecta");
            }
        } catch (err) {
            setError(err.response?.status === 401
                ? "Usuario o contraseña incorrecta"
                : apiErrorMessage(err, "No se pudo iniciar sesión. Probá de nuevo en unos minutos."));
        } finally {
            setIsLoading(false);
        }
    };

    const toggleShowPassword = () => setShowPassword((prev) => !prev);

    return (
        <div className="login-container">
            <div className="login-box">
                <div className="login-header">
                    <img className="harmos-logo" src={logo} alt="Isotipo de Harmos" width={90} height={89} />
                    <img className="login-logo" src={wordmarkLogo} alt="Logo de Harmos" width={200} height={61} />
                </div>
                
                <form onSubmit={handleSubmit} className="login-form">
                    <div className="form-group">
                        <div className="input-group">
                            <FaEnvelope className="input-icon" />
                            <input
                                type="text"
                                autoComplete="email"
                                name="email"
                                placeholder="Correo electrónico"
                                value={email.value}
                                onChange={email.onChange}
                                onBlur={email.onBlur}
                                className={email.error ? 'form-input error-input' : 'form-input'}
                            />
                        </div>
                        {email.error && <FieldError fontSize="0.97rem">{email.error}</FieldError>}
                    </div>

                    <div className="form-group">
                        <div className="input-group password-group">
                            <FaLock className="input-icon" />
                            <input
                                type={showPassword ? "text" : "password"}
                                name="password"
                                placeholder="Contraseña"
                                value={password.value}
                                onChange={password.onChange}
                                onBlur={password.onBlur}
                                className={password.error ? 'form-input error-input' : 'form-input'}
                            />
                            <button
                                type="button"
                                className="toggle-password-btn"
                                onClick={toggleShowPassword}
                                tabIndex={-1}
                                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                            >
                                {showPassword ? <FaEyeSlash /> : <FaEye />}
                            </button>
                        </div>
                        {password.error && <FieldError fontSize="0.97rem">{password.error}</FieldError>}
                        {error && <FieldError fontSize="0.97rem">{error}</FieldError>}
                    </div>

                    <div className="form-options">
                        <Link to="/forgot-password" className="forgot-password">
                            ¿Olvidaste tu contraseña?
                        </Link>
                    </div>

                    <button 
                        type="submit" 
                        className="login-button"
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <>
                                <FaSpinner className="spinner" />
                                Iniciando sesión...
                            </>
                        ) : (
                            'Iniciar sesión'
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Center;
