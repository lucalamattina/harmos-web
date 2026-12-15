import './AnnouncementBoard.css';
import React, { useContext } from 'react';
import { Button, Container, Spinner } from 'react-bootstrap';
import { FaPlus } from 'react-icons/fa';
import api from '../../api/api';
import { AuthContext } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { parseApiError, PERMISSION_DENIED_MESSAGE } from '../../utils/apiErrors';
import Pagination from '../Pagination/Pagination';
import AnnouncementCard from './AnnouncementCard';
import AnnouncementFormModal from './AnnouncementFormModal';
import { useAnnouncementForm } from './useAnnouncementForm';
import { useAnnouncements } from './useAnnouncements';

const AnnouncementBoard = () => {
    const { isAdmin, currentUser } = useContext(AuthContext);
    const confirm = useConfirm();
    const {
        announcements, page, setPage, totalPages, loading, error, setError, fetchAnnouncements,
    } = useAnnouncements();
    const form = useAnnouncementForm({ fetchAnnouncements });

    const canModify = ({ createdByUserId }) =>
        isAdmin || (currentUser?.id != null && currentUser.id === createdByUserId);

    const handleDelete = (announcement) => {
        confirm({
            title: 'Eliminar anuncio',
            message: `¿Seguro que querés eliminar el anuncio "${announcement.title}"?`,
            onConfirm: async () => {
                try {
                    await api.delete(`/api/announcements/${announcement.id}`);
                    await fetchAnnouncements();
                } catch (err) {
                    const { message, status } = parseApiError(err, 'Error al eliminar el anuncio');
                    if (status === 403) {
                        setError(PERMISSION_DENIED_MESSAGE);
                    } else if (status === 404) {
                        setError('El anuncio ya no existe.');
                        await fetchAnnouncements();
                    } else {
                        setError(message || 'Error al eliminar el anuncio');
                    }
                }
            },
        });
    };

    if (loading) return (
        <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '200px' }}>
            <div className="text-center">
                <Spinner animation="border" role="status" variant="primary">
                    <span className="visually-hidden">Cargando...</span>
                </Spinner>
            </div>
        </Container>
    );
    if (error) return (
        <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '200px' }}>
            <div className="text-center text-danger">
                <i className="bi bi-exclamation-triangle-fill fs-1"></i>
                <p className="mt-2">{error}</p>
            </div>
        </Container>
    );

    return (
        <Container>
            {isAdmin && (
                <div className="d-flex justify-content-end mb-3">
                    <Button variant="primary" onClick={form.openNew}>
                        <FaPlus className="me-1" /> Nuevo anuncio
                    </Button>
                </div>
            )}
            {announcements.map(announcement => (
                <AnnouncementCard
                    key={announcement.id}
                    announcement={announcement}
                    canModify={canModify(announcement)}
                    onEdit={() => form.openEdit(announcement)}
                    onDelete={() => handleDelete(announcement)}
                />
            ))}

            <Pagination page={page} totalPages={totalPages} onChange={setPage} />

            <AnnouncementFormModal form={form} />
        </Container>
    );
};

export default AnnouncementBoard;
