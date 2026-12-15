import React, { useState, useEffect, useCallback } from 'react';
import { Dropdown, Badge, Alert } from 'react-bootstrap';
import { FaBell } from 'react-icons/fa';
import { getNotifications, markNotificationAsRead } from '../../api/notifications';
import api from '../../api/api';
import AnnouncementModal from '../AnnouncementBoard/AnnouncementModal';
import { formatRelativeDate } from '../../utils/dateUtils';
import { usePeriodicSync } from '../../hooks/usePeriodicSync';
import './Notifications.css';

const Notifications = () => {
    const [notifications, setNotifications] = useState([]);
    const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);
    const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
    const [authorName, setAuthorName] = useState('');
    const [error, setError] = useState('');

    const unreadCount = notifications.filter(notif => !notif.read).length;

    const handleNotificationsUpdate = useCallback((data) => {
        if (data) {
            setNotifications(data);
            setError('');
        }
    }, []);

    const fetchNotifications = useCallback(async () => {
        try {
            setError('');
            const data = await getNotifications();
            handleNotificationsUpdate(data);
        } catch (error) {
            console.error('Error fetching notifications:', error);
            if (error.response?.status === 401) {
                setError('Tu sesión expiró. Volvé a iniciar sesión.');
            } else if (error.response?.status === 403) {
                setError('No tenés permisos para acceder a las notificaciones.');
            } else {
                setError('Error al cargar las notificaciones.');
            }
        }
    }, [handleNotificationsUpdate]);

    const handleNotificationClick = async (notification) => {
        try {
            setError('');
            if (!notification.read) {
                await markNotificationAsRead(notification.id);
                setNotifications(prev => prev.map(notif =>
                    notif.id === notification.id
                        ? { ...notif, read: true }
                        : notif
                ));
            }

            if (notification.announcementId) {
                const announcementResponse = await api.get(`/api/announcements/${notification.announcementId}`);
                setSelectedAnnouncement(announcementResponse.data);
                
                const authorResponse = await api.get(`/api/users/${announcementResponse.data.createdByUserId}`);
                setAuthorName(authorResponse.data.name);
                
                setShowAnnouncementModal(true);
            }
        } catch (error) {
            console.error('Error handling notification:', error);
            if (error.response?.status === 401) {
                setError('Tu sesión expiró. Volvé a iniciar sesión.');
            } else if (error.response?.status === 403) {
                setError('No tenés permisos para realizar esta acción.');
            } else {
                setError('Error al procesar la notificación.');
            }
        }
    };

    usePeriodicSync(
        handleNotificationsUpdate,
        null,
        120000
    );

    useEffect(() => {
        fetchNotifications();
    }, [fetchNotifications]);

    return (
        <>
            <Dropdown align="end">
                <Dropdown.Toggle variant="link" id="notification-dropdown" className="nav-icon-button">
                    <FaBell className="nav-icon" />
                    {unreadCount > 0 && (
                        <Badge 
                            bg="danger" 
                            pill 
                            className="position-absolute"
                            style={{ 
                                fontSize: '0.7rem',
                                top: '-2px',
                                right: '-2px',
                                minWidth: '18px',
                                height: '18px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}
                        >
                            {unreadCount > 99 ? '99+' : unreadCount}
                        </Badge>
                    )}
                </Dropdown.Toggle>

                <Dropdown.Menu className="notification-dropdown">
                    <Dropdown.Header>
                        <span>Notificaciones</span>
                    </Dropdown.Header>
                    {error && (
                        <div className="px-3 py-2">
                            <Alert variant="danger" className="mb-0 py-2">
                                <small>{error}</small>
                            </Alert>
                        </div>
                    )}
                    <div className="notification-list">
                        {notifications.length === 0 && !error ? (
                            <Dropdown.Item disabled>No hay notificaciones</Dropdown.Item>
                        ) : (
                            notifications.map(notification => (
                                <Dropdown.Item
                                    key={notification.id}
                                    onClick={() => handleNotificationClick(notification)}
                                    className={`notification-item ${!notification.read ? 'unread' : ''}`}
                                    style={{ cursor: notification.announcementId ? 'pointer' : 'default' }}
                                >
                                    <div className="notification-content">
                                        <p className="notification-text">{notification.message}</p>
                                        <small className="notification-date">
                                            {formatRelativeDate(notification.date)}
                                        </small>
                                    </div>
                                </Dropdown.Item>
                            ))
                        )}
                    </div>
                </Dropdown.Menu>
            </Dropdown>

            <AnnouncementModal
                key={selectedAnnouncement?.id}
                show={showAnnouncementModal}
                onHide={() => setShowAnnouncementModal(false)}
                announcement={selectedAnnouncement}
                authorName={authorName}
            />
        </>
    );
};

export default Notifications; 