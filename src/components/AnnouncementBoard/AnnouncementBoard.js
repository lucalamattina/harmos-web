import './AnnouncementBoard.css';
import React, { useContext } from 'react';
import { Button, Container } from 'react-bootstrap';
import { FaPlus } from 'react-icons/fa';
import api from '../../api/api';
import { AuthContext } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { apiErrorMessage } from '../../utils/apiErrors';
import LoadError from '../LoadError/LoadError';
import Pagination from '../Pagination/Pagination';
import AnnouncementCard from './AnnouncementCard';
import AnnouncementFormModal from './AnnouncementFormModal';
import { useAnnouncementForm } from './useAnnouncementForm';
import { useAnnouncements } from './useAnnouncements';
import PageLoader from '../PageLoader/PageLoader';

const AnnouncementBoard = () => {
    const { isAdmin, currentUser } = useContext(AuthContext);
    const confirm = useConfirm();
    const {
        announcements, page, setPage, totalPages, loading, fetching, error, fetchAnnouncements,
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
                    if (err.response?.status === 404) {
                        await fetchAnnouncements();
                        throw new Error('El anuncio ya no existe.');
                    }
                    throw new Error(apiErrorMessage(err, 'Error al eliminar el anuncio'));
                }
            },
        });
    };

    if (loading) return <PageLoader />;

    return (
        <Container>
            {isAdmin && (
                <div className="d-flex justify-content-end mb-3">
                    <Button variant="primary" onClick={form.openNew}>
                        <FaPlus className="me-1" /> Nuevo anuncio
                    </Button>
                </div>
            )}
            {error && <LoadError message={error} isLoading={fetching} onRetry={fetchAnnouncements} />}
            {!error && announcements.map(announcement => (
                <AnnouncementCard
                    key={announcement.id}
                    announcement={announcement}
                    canModify={canModify(announcement)}
                    onEdit={() => form.openEdit(announcement)}
                    onDelete={() => handleDelete(announcement)}
                />
            ))}

            {!error && <Pagination page={page} totalPages={totalPages} onChange={setPage} />}

            <AnnouncementFormModal form={form} />
        </Container>
    );
};

export default AnnouncementBoard;
