import React, { useContext, useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthContext } from "../../context/AuthContext";

const PrivateRoute = () => {
    const { isAuthenticated } = useContext(AuthContext);
    const location = useLocation();

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token && isAuthenticated) {
            // Stored state says authenticated but the token is gone: log out.
            window.dispatchEvent(new Event('auth-logout'));
        }
    }, [isAuthenticated]);

    if (!isAuthenticated) {
        // Remember where the user was to redirect back after login.
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    return <Outlet />;
};

export default PrivateRoute;