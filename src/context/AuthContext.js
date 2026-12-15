import React, { createContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [sessionCheckFailed, setSessionCheckFailed] = useState(false);
    const [loggedOut, setLoggedOut] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);
    const navigate = useNavigate();

    const checkUserRoles = (user) => {
        if (!user || !user.roles) return false;
        return user.roles.includes('ADMIN') || user.roles.includes('ADMINISTRATOR');
    };

    const fetchCurrentUser = useCallback(async () => {
        try {
            const response = await api.get('/api/users/me');
            const userData = response.data;
            setCurrentUser(userData);
            setIsAdmin(checkUserRoles(userData));

            return userData;
        } catch (error) {
            console.error('Error fetching current user:', error);
            setIsAdmin(false);
            setCurrentUser(null);
            throw error;
        }
    }, []);

    const clearSession = useCallback(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        setIsAuthenticated(false);
        setIsAdmin(false);
        setCurrentUser(null);
        setSessionCheckFailed(false);
    }, []);

    const checkSession = useCallback(async () => {
        if (!localStorage.getItem('token')) {
            clearSession();
            return;
        }
        try {
            await fetchCurrentUser();
            setIsAuthenticated(true);
            setSessionCheckFailed(false);
        } catch (error) {
            if (error.response?.status === 401) clearSession();
            else setSessionCheckFailed(true);
        }
    }, [clearSession, fetchCurrentUser]);

    useEffect(() => {
        window.addEventListener('auth-logout', clearSession);
        checkSession().then(() => setIsLoading(false));
        localStorage.removeItem('scheduler_errors');

        return () => window.removeEventListener('auth-logout', clearSession);
    }, [checkSession, clearSession]);

    const login = async (token, destination = '/') => {
        try {
            localStorage.setItem('token', token);
            await fetchCurrentUser();
            setIsAuthenticated(true);
            setSessionCheckFailed(false);
            setLoggedOut(false);
            navigate(destination, { replace: true });
        } catch (error) {
            clearSession();
            throw error;
        }
    };

    const logout = () => {
        setLoggedOut(true);
        clearSession();
    };

    if (isLoading) {
        return null;
    }

    return (
        <AuthContext.Provider value={{ 
            isAuthenticated, 
            sessionCheckFailed,
            checkSession,
            loggedOut,
            isAdmin, 
            currentUser,
            setCurrentUser,
            setIsAdmin,
            login, 
            logout 
        }}>
            {children}
        </AuthContext.Provider>
    );
};