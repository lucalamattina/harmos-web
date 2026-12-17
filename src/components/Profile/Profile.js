import React, { useState, useEffect, useContext } from 'react';
import { Container, Card, Row, Col, Alert, Button } from 'react-bootstrap';
import { FaUser, FaEnvelope, FaPhone, FaGraduationCap, FaLock } from 'react-icons/fa';
import api from '../../api/api';
import { getTokenUserId } from '../../utils/auth';
import { AuthContext } from '../../context/AuthContext';
import SpecialtyBadge from '../SpecialtyBadge/SpecialtyBadge';
import ChangePasswordModal from './ChangePasswordModal';
import './Profile.css';
import PageLoader from '../PageLoader/PageLoader';

const Profile = () => {
    const { isAdmin } = useContext(AuthContext);
    const [loading, setLoading] = useState(true);
    const [changingPassword, setChangingPassword] = useState(false);
    const [passwordChanged, setPasswordChanged] = useState(false);
    const [error, setError] = useState('');
    const [userData, setUserData] = useState({
        name: '',
        email: '',
        phone: '',
        specialty: ''
    });

    const fetchUserData = async () => {
        try {
            const userId = getTokenUserId();
            if (!userId) {
                setError('No se pudo obtener el usuario actual');
                setLoading(false);
                return;
            }
            const response = await api.get(`/api/users/${userId}`);
            setUserData(response.data);
            setLoading(false);
        } catch (err) {
            setError('Error al cargar los datos del usuario');
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUserData();
    }, []);

    const openPasswordForm = () => {
        setPasswordChanged(false);
        setChangingPassword(true);
    };

    if (loading) {
        return <PageLoader />;
    }

    return (
        <Container className="profile-container">
            <Row className="justify-content-center">
                <Col md={8}>
                    <Card className="profile-card">
                        <Card.Header className="profile-header">
                            <h2>Mi perfil</h2>
                        </Card.Header>
                        <Card.Body>
                            {error && <Alert variant="danger">{error}</Alert>}
                            
                            <dl className="profile-data">
                                <div className="profile-row">
                                    <dt className="profile-label"><FaUser className="me-2" /> Nombre</dt>
                                    <dd className="profile-info">{userData.name}</dd>
                                </div>
                                <div className="profile-row">
                                    <dt className="profile-label"><FaEnvelope className="me-2" /> Correo electrónico</dt>
                                    <dd className="profile-info">{userData.email}</dd>
                                </div>
                                <div className="profile-row">
                                    <dt className="profile-label"><FaPhone className="me-2" /> Teléfono</dt>
                                    <dd className="profile-info">{userData.phone || 'No especificado'}</dd>
                                </div>
                                {!isAdmin && (
                                    <div className="profile-row">
                                        <dt className="profile-label"><FaGraduationCap className="me-2" /> Especialidad</dt>
                                        <dd className="profile-info">
                                            {userData.specialty ? (
                                                <SpecialtyBadge name={userData.specialty} />
                                            ) : (
                                                'Sin especialidad asignada'
                                            )}
                                        </dd>
                                    </div>
                                )}
                            </dl>
                            <p className="profile-note">
                                Para cambiar estos datos, pedíselo a la administración.
                            </p>

                            {passwordChanged && (
                                <Alert variant="success" className="mt-3 mb-0">
                                    Cambiaste tu contraseña.
                                </Alert>
                            )}
                            <Button variant="outline-primary" className="profile-password-button" onClick={openPasswordForm}>
                                <FaLock className="me-2" />
                                Cambiar contraseña
                            </Button>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {changingPassword && (
                <ChangePasswordModal
                    onHide={() => setChangingPassword(false)}
                    onChanged={() => {
                        setChangingPassword(false);
                        setPasswordChanged(true);
                    }}
                />
            )}
        </Container>
    );
};

export default Profile;
