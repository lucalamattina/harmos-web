import React, { useContext, useEffect, useState } from 'react';
import { Alert, Button, Card, Container, Tab, Tabs } from 'react-bootstrap';
import { FaPlus } from 'react-icons/fa';
import api from '../../api/api';
import { AuthContext } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { parseApiError } from '../../utils/apiErrors';
import { useMobileDetection } from '../../hooks/useMobileDetection';
import { Forbidden } from '../ErrorPages';
import FilterCard from '../FilterCard/FilterCard';
import Pagination from '../Pagination/Pagination';
import AssignSpecialtyModal from './AssignSpecialtyModal';
import SpecialtyFormModal from './SpecialtyFormModal';
import SpecialtyTable from './SpecialtyTable';
import UserCards from './UserCards';
import UserFilters from './UserFilters';
import UserFormModal from './UserFormModal';
import UserTable from './UserTable';
import { useAdminUsers } from './useAdminUsers';
import { useAssignSpecialty } from './useAssignSpecialty';
import { useSpecialties } from './useSpecialties';
import { useSpecialtyForm } from './useSpecialtyForm';
import { useUserForm } from './useUserForm';
import './AdminPanel.css';

const deleteError = (err, fallback) => {
    const { message, status } = parseApiError(err, fallback);
    return new Error(status === 409 ? message : fallback);
};

const AdminPanel = () => {
    const { isAdmin, currentUser } = useContext(AuthContext);
    const confirm = useConfirm();
    const isMobile = useMobileDetection();
    const [filtersExpanded, setFiltersExpanded] = useState(!isMobile);

    const {
        users, pagination, error: usersError, filters, setFilter, clearFilters, changePage, reload: reloadUsers,
    } = useAdminUsers({ enabled: isAdmin });
    const { specialties, error: specialtiesError, reload: reloadSpecialties } = useSpecialties({ enabled: isAdmin });
    const userForm = useUserForm({ onSaved: reloadUsers });
    const specialtyForm = useSpecialtyForm({ onSaved: reloadSpecialties });
    const assignForm = useAssignSpecialty({ onAssigned: reloadUsers });

    useEffect(() => {
        setFiltersExpanded(!isMobile);
    }, [isMobile]);

    const handleDeleteUser = (user) => {
        confirm({
            title: 'Eliminar usuario',
            message: `¿Seguro que querés eliminar a ${user.name}?`,
            warning: 'También se eliminan sus horarios y sus anuncios. Esta acción no se puede deshacer.',
            onConfirm: async () => {
                try {
                    await api.delete(`/api/users/${user.id}`);
                } catch (err) {
                    throw deleteError(err, 'Error al eliminar usuario');
                }
                reloadUsers();
            },
        });
    };

    const handleDeleteSpecialty = (specialty) => {
        confirm({
            title: 'Eliminar especialidad',
            message: `¿Seguro que querés eliminar la especialidad ${specialty.name}?`,
            onConfirm: async () => {
                try {
                    await api.delete(`/api/specialties/${specialty.id}`);
                } catch (err) {
                    throw deleteError(err, 'Error al eliminar especialidad');
                }
                reloadSpecialties();
            },
        });
    };

    const userActions = {
        onEdit: userForm.openEdit,
        onAssign: assignForm.open,
        onDelete: handleDeleteUser,
    };

    if (!isAdmin) {
        return <Forbidden />;
    }

    return (
        <Container className="admin-panel mt-4">
            <h2>Panel de administración</h2>
            {usersError && <Alert variant="danger">{usersError}</Alert>}
            {specialtiesError && <Alert variant="danger">{specialtiesError}</Alert>}

            <Tabs defaultActiveKey="users" className="mb-3">
                <Tab eventKey="users" title="Usuarios">
                    <FilterCard
                        expanded={filtersExpanded}
                        onToggle={() => setFiltersExpanded(!filtersExpanded)}
                        activeCount={Object.values(filters).filter(Boolean).length}
                        onClear={clearFilters}
                        action={
                            <Button className="create-button" onClick={userForm.openNew}>
                                <FaPlus className="me-2" />
                                Nuevo usuario
                            </Button>
                        }
                    >
                        <UserFilters filters={filters} setFilter={setFilter} specialties={specialties} />
                    </FilterCard>
                    <Card>
                        <Card.Body>
                            <UserTable users={users} currentUserId={currentUser?.id} actions={userActions} />
                            <UserCards users={users} currentUserId={currentUser?.id} actions={userActions} />
                            <Pagination
                                page={pagination.currentPage}
                                totalPages={pagination.totalPages}
                                onChange={changePage}
                            />
                        </Card.Body>
                    </Card>
                </Tab>

                <Tab eventKey="specialties" title="Especialidades">
                    <Card>
                        <Card.Body>
                            <div className="d-flex justify-content-end mb-3">
                                <Button className="create-button" onClick={specialtyForm.openNew}>
                                    <FaPlus className="me-2" />
                                    Nueva especialidad
                                </Button>
                            </div>
                            <SpecialtyTable
                                specialties={specialties}
                                actions={{ onEdit: specialtyForm.openEdit, onDelete: handleDeleteSpecialty }}
                            />
                        </Card.Body>
                    </Card>
                </Tab>
            </Tabs>

            <UserFormModal form={userForm} specialties={specialties} />
            <SpecialtyFormModal form={specialtyForm} />
            <AssignSpecialtyModal form={assignForm} specialties={specialties} />
        </Container>
    );
};

export default AdminPanel;
