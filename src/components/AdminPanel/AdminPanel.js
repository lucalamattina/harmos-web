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
import { useSpecialties } from './useSpecialties';
import { useSpecialtyForm } from './useSpecialtyForm';
import { useUserForm } from './useUserForm';
import './AdminPanel.css';

const deleteError = (err, fallback) => {
    const { message, status } = parseApiError(err, fallback);
    return new Error(status === 409 ? message : fallback);
};

const AdminPanel = () => {
    const { isAdmin } = useContext(AuthContext);
    const confirm = useConfirm();
    const isMobile = useMobileDetection();
    const [error, setError] = useState('');
    const [filtersExpanded, setFiltersExpanded] = useState(!isMobile);
    const [userToAssign, setUserToAssign] = useState(null);
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [selectedSpecialty, setSelectedSpecialty] = useState(null);

    const { users, pagination, filters, setFilter, clearFilters, fetchUsers } = useAdminUsers({ onError: setError });
    const { specialties, fetchSpecialties } = useSpecialties({ onError: setError });
    const userForm = useUserForm({ onSaved: () => fetchUsers(0) });
    const specialtyForm = useSpecialtyForm({
        specialty: selectedSpecialty,
        setSpecialty: setSelectedSpecialty,
        onSaved: fetchSpecialties,
    });

    useEffect(() => {
        setFiltersExpanded(!isMobile);
    }, [isMobile]);

    useEffect(() => {
        if (isAdmin) {
            fetchUsers(0, filters);
            fetchSpecialties();
        }
    }, [isAdmin, fetchUsers, fetchSpecialties, filters]);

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
                fetchUsers(0);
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
                fetchSpecialties();
            },
        });
    };

    const handleAssignSpecialty = async (e) => {
        e.preventDefault();
        try {
            await api.post(`/api/users/${userToAssign.id}/specialties/${selectedSpecialty.id}`);
            setShowAssignModal(false);
            fetchUsers(0);
        } catch (err) {
            setError('Error al asignar especialidad');
        }
    };

    const userActions = {
        onEdit: userForm.openEdit,
        onAssign: (user) => {
            setUserToAssign(user);
            setShowAssignModal(true);
        },
        onDelete: handleDeleteUser,
    };

    if (!isAdmin) {
        return <Forbidden />;
    }

    return (
        <Container className="admin-panel mt-4">
            <h2>Panel de administración</h2>
            {error && <Alert variant="danger">{error}</Alert>}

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
                            <UserTable users={users} actions={userActions} />
                            <UserCards users={users} actions={userActions} />
                            <Pagination
                                page={pagination.currentPage}
                                totalPages={pagination.totalPages}
                                onChange={(page) => fetchUsers(page)}
                            />
                        </Card.Body>
                    </Card>
                </Tab>

                <Tab eventKey="specialties" title="Especialidades">
                    <Card>
                        <Card.Body>
                            <Button variant="primary" className="mb-3" onClick={specialtyForm.openNew}>
                                <FaPlus /> Nueva especialidad
                            </Button>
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
            <AssignSpecialtyModal
                show={showAssignModal}
                specialties={specialties}
                selected={selectedSpecialty}
                onSelect={setSelectedSpecialty}
                onHide={() => setShowAssignModal(false)}
                onSubmit={handleAssignSpecialty}
            />
        </Container>
    );
};

export default AdminPanel;
