import React, { useState, useEffect, useCallback, useContext } from 'react';
import { Container, Card, Row, Col, Alert, Badge, Table, Spinner } from 'react-bootstrap';
import { FaUser, FaEnvelope, FaPhone, FaGraduationCap, FaUsers } from 'react-icons/fa';
import api from '../../api/api';
import { PATIENT_SORT } from '../../api/patients';
import { getTokenUserId } from '../../utils/auth';
import { AuthContext } from '../../context/AuthContext';
import './Profile.css';

const Profile = () => {
    const { isAdmin } = useContext(AuthContext);
    const [loading, setLoading] = useState(true);
    const [loadingPatients, setLoadingPatients] = useState(true);
    const [error, setError] = useState('');
    const [patientsError, setPatientsError] = useState('');
    const [userData, setUserData] = useState({
        name: '',
        email: '',
        phone: '',
        specialty: ''
    });
    const [patients, setPatients] = useState([]);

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

    const fetchMyPatients = useCallback(async () => {
        try {
            setPatientsError('');
            setLoadingPatients(true);
            
            // The backend returns every patient to any user, so filter explicitly
            // by the current user's id (the `sub` claim).
            const userId = getTokenUserId();
            if (!userId) {
                setPatientsError('No se pudo obtener el usuario actual');
                setLoadingPatients(false);
                return;
            }

            const params = new URLSearchParams([['doctorId', userId], ['page', '0'], ['size', '1000'], ...PATIENT_SORT]);
            const response = await api.get(`/api/patients?${params.toString()}`);
            const patientsData = response.data;
            
            let patients = [];
            if (Array.isArray(patientsData)) {
                patients = patientsData;
            } else if (patientsData && Array.isArray(patientsData.content)) {
                patients = patientsData.content;
            } else if (patientsData && patientsData.content) {
                patients = patientsData.content;
            } else {
                patients = [];
            }
            
            setPatients(patients);
            setLoadingPatients(false);
        } catch (err) {
            console.error('Error al cargar pacientes:', err);
            setPatientsError('Error al cargar los pacientes');
            setPatients([]);
            setLoadingPatients(false);
        }
    }, []);

    useEffect(() => {
        fetchUserData();
        if (!isAdmin) fetchMyPatients();
    }, [fetchMyPatients, isAdmin]);

    if (loading) {
        return (
            <Container className="profile-container">
                <div className="text-center">
                    <div className="spinner-border text-primary" role="status">
                        <span className="visually-hidden">Cargando...</span>
                    </div>
                </div>
            </Container>
        );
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
                                                <Badge bg="primary" className="specialty-badge">
                                                    {userData.specialty}
                                                </Badge>
                                            ) : (
                                                'Sin especialidad asignada'
                                            )}
                                        </dd>
                                    </div>
                                )}
                            </dl>
                            <p className="profile-note">
                                Para cambiar estos datos, pedíselo a la administración. Para cambiar tu contraseña, usá "¿Olvidaste tu contraseña?" al iniciar sesión.
                            </p>
                        </Card.Body>
                    </Card>

                    {!isAdmin && (
                        <Card className="profile-card mt-4">
                            <Card.Header className="profile-header">
                                <h3><FaUsers className="me-2" />Mis pacientes</h3>
                            </Card.Header>
                            <Card.Body>
                                {patientsError && <Alert variant="danger">{patientsError}</Alert>}
                            
                                {loadingPatients ? (
                                    <div className="text-center py-4">
                                        <Spinner animation="border" variant="primary" />
                                        <p className="mt-2 text-muted">Cargando pacientes...</p>
                                    </div>
                                ) : patients.length > 0 ? (
                                    <>
                                        <div className="mb-3">
                                            <Badge bg="info" className="me-2">
                                                {patients.length} paciente{patients.length !== 1 ? 's' : ''} registrado{patients.length !== 1 ? 's' : ''}
                                            </Badge>
                                        </div>
                                        <Table responsive hover className="profile-patients-table">
                                            <thead>
                                                <tr>
                                                    <th>Nombre</th>
                                                    <th>Teléfono</th>
                                                    <th>Estado</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {patients.map(patient => (
                                                    <tr key={patient.id}>
                                                        <td>
                                                            <strong>{`${patient.firstName} ${patient.lastName}`}</strong>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex align-items-center">
                                                                <i className="bi bi-telephone me-2"></i>
                                                                {patient.phone || 'No especificado'}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className={`badge bg-${
                                                                patient.status === 'ACTIVE' ? 'success' : 
                                                                patient.status === 'INACTIVE' ? 'danger' : 
                                                                patient.status === 'DISCHARGED' ? 'info' :
                                                                patient.status === 'PENDING' ? 'warning' :
                                                                patient.status === 'REFERRED' ? 'primary' : 'secondary'
                                                            }`}>
                                                                {patient.status === 'ACTIVE' ? 'Activo' : 
                                                                 patient.status === 'INACTIVE' ? 'Inactivo' : 
                                                                 patient.status === 'DISCHARGED' ? 'Dado de alta' :
                                                                 patient.status === 'PENDING' ? 'Pendiente' :
                                                                 patient.status === 'REFERRED' ? 'Derivado' : (patient.status || 'Desconocido')}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    </>
                                ) : (
                                    <div className="text-center py-4">
                                        <FaUsers size={48} className="text-muted mb-3" />
                                        <h5 className="text-muted">No tenés pacientes asignados en este momento</h5>
                                    </div>
                                )}
                            </Card.Body>
                        </Card>
                    )}
                </Col>
            </Row>
        </Container>
    );
};

export default Profile; 