import { useEffect, useCallback, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { getNotifications } from '../api/notifications';
import api from '../api/api';

/**
 * Periodically syncs notifications and the current user's data.
 * @param {Function} onNotificationsUpdate - Called with the latest notifications
 * @param {Function} onUserUpdate - Called when the user's data changed (optional)
 * @param {number} intervalMs - Interval in milliseconds (default: 2 minutes)
 */
export const usePeriodicSync = (onNotificationsUpdate, onUserUpdate = null, intervalMs = 120000) => {
    const { isAuthenticated, currentUser, setCurrentUser, setIsAdmin } = useContext(AuthContext);

    const checkUserRoles = (user) => {
        if (!user || !user.roles) return false;
        return user.roles.includes('ADMIN') || user.roles.includes('ADMINISTRATOR');
    };

    const syncData = useCallback(async () => {
        if (!isAuthenticated) return;

        try {
            const promises = [
                getNotifications().catch(error => {
                    console.error('Error fetching notifications during sync:', error);
                    return null;
                })
            ];

            if (onUserUpdate || currentUser) {
                promises.push(
                    api.get('/api/users/me').catch(error => {
                        console.error('Error fetching user during sync:', error);
                        // A 401 is already handled by the axios interceptor (logout).
                        return null;
                    })
                );
            }

            const results = await Promise.all(promises);
            const [notificationsData, userResponse] = results;

            if (notificationsData && onNotificationsUpdate) {
                onNotificationsUpdate(notificationsData);
            }

            if (userResponse?.data) {
                const userData = userResponse.data;
                
                // Only update on changes to avoid unnecessary re-renders.
                if (JSON.stringify(currentUser) !== JSON.stringify(userData)) {
                    setCurrentUser?.(userData);
                    setIsAdmin?.(checkUserRoles(userData));
                    
                    if (onUserUpdate) {
                        onUserUpdate(userData);
                    }
                }
            }
        } catch (error) {
        }
    }, [isAuthenticated, onNotificationsUpdate, onUserUpdate, currentUser, setCurrentUser, setIsAdmin]);

    useEffect(() => {
        if (!isAuthenticated) return;

        syncData();

        const pollInterval = setInterval(syncData, intervalMs);

        return () => clearInterval(pollInterval);
    }, [isAuthenticated, syncData, intervalMs]);

    return { syncNow: syncData };
};

export default usePeriodicSync; 