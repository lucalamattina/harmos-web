import { useState } from 'react';
import api from '../../api/api';
import { apiErrorMessage } from '../../utils/apiErrors';

export const useAssignSpecialty = ({ onAssigned }) => {
    const [show, setShow] = useState(false);
    const [user, setUser] = useState(null);
    const [specialtyId, setSpecialtyId] = useState('');
    const [error, setError] = useState('');

    const open = (userToAssign) => {
        setUser(userToAssign);
        setSpecialtyId('');
        setError('');
        setShow(true);
    };

    const close = () => setShow(false);

    const submit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            await api.post(`/api/users/${user.id}/specialties/${specialtyId}`);
            close();
            onAssigned();
        } catch (err) {
            setError(apiErrorMessage(err, 'Error al asignar especialidad'));
        }
    };

    return { show, specialtyId, setSpecialtyId, error, open, close, submit };
};
