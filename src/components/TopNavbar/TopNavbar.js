import { Navbar, Container, Dropdown } from "react-bootstrap";
import { Link, NavLink } from "react-router-dom";
import "./TopNavbar.css";
import logo from "../../resources/images/harmos-logo-transparent.png";
import { useContext } from "react";
import { FaUserCircle, FaSignOutAlt, FaUserShield } from 'react-icons/fa';
import { AuthContext } from "../../context/AuthContext";
import Notifications from "../Notifications/Notifications";

const TopNavbar = () => {
    const { logout, isAdmin } = useContext(AuthContext);

    const handleLogout = () => {
        logout();
    };

    return (
        <Navbar collapseOnSelect expand="lg" className="navbar-shadow">
            <Container fluid className="px-4 d-flex align-items-center justify-content-between">
                <Navbar.Brand as={Link} to="/" className="d-flex align-items-center">
                    <img className="Logo-Harmos" src={logo} alt="Logo" />
                </Navbar.Brand>

                <div className="flex-grow-1 d-flex justify-content-center">
                    <h1 id="headerTitle">Harmos</h1>
                </div>

                <div className="d-flex align-items-center">
                    {isAdmin && (
                        <NavLink to="/admin" className="nav-icon-button me-3" aria-label="Panel de administración">
                            <FaUserShield className="nav-icon" />
                        </NavLink>
                    )}

                    <div className="me-3">
                        <Notifications />
                    </div>

                    <Dropdown align="end">
                        <Dropdown.Toggle as="div" className="nav-icon-button">
                            <FaUserCircle className="nav-icon" />
                        </Dropdown.Toggle>

                        <Dropdown.Menu className="profile-dropdown">
                            <Dropdown.Header>Mi cuenta</Dropdown.Header>
                            <Dropdown.Item as={Link} to="/profile">
                                <FaUserCircle className="me-2" /> Perfil
                            </Dropdown.Item>
                            <Dropdown.Divider />
                            <Dropdown.Item onClick={handleLogout} className="text-danger">
                                <FaSignOutAlt className="me-2" /> Cerrar sesión
                            </Dropdown.Item>
                        </Dropdown.Menu>
                    </Dropdown>
                </div>
            </Container>
        </Navbar>
    );
};

export default TopNavbar;
