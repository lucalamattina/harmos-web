import React, { useContext, useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthContext } from "../../context/AuthContext";
import { ConnectionError } from "../ErrorPages";

const PrivateRoute = () => {
    const { isAuthenticated, sessionCheckFailed, checkSession, loggedOut, logout } = useContext(AuthContext);
    const location = useLocation();

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token && isAuthenticated) {
            // Stored state says authenticated but the token is gone: log out.
            window.dispatchEvent(new Event('auth-logout'));
        }
    }, [isAuthenticated]);

    if (sessionCheckFailed) {
        return <ConnectionError onRetry={checkSession} onLogout={logout} />;
    }

    if (!isAuthenticated) {
        // Remember where the user was to redirect back after login, unless they chose to leave.
        return <Navigate to="/login" state={loggedOut ? null : { from: location }} replace />;
    }

    return <Outlet />;
};

export default PrivateRoute;