import { useState } from 'react';
import api from '../../api/api';
import { useValidatedForm } from '../../hooks/useValidatedForm';
import { showSaveError } from '../../utils/showSaveError';
import { userValidators } from '../../utils/validators';

const EMPTY_USER = {
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    phone: '',
    specialty: '',
    roles: ['DOCTOR'],
};

export const useUserForm = ({ onSaved }) => {
    const [show, setShow] = useState(false);
    const [user, setUser] = useState(null);
    const { reset: resetForm, ...form } = useValidatedForm(EMPTY_USER, userValidators(Boolean(user)));

    const reset = () => {
        setUser(null);
        resetForm();
    };

    const openNew = () => {
        reset();
        setShow(true);
    };

    const openEdit = (userToEdit) => {
        setUser(userToEdit);
        form.setValues({
            firstName: userToEdit.firstName || '',
            lastName: userToEdit.lastName || '',
            email: userToEdit.email,
            phone: userToEdit.phone,
            specialty: userToEdit.specialty || '',
            roles: Array.isArray(userToEdit.roles) ? userToEdit.roles : [userToEdit.role || 'DOCTOR'],
            password: '',
        });
        setShow(true);
    };

    const close = () => {
        setShow(false);
        reset();
    };

    const submit = async (e) => {
        e.preventDefault();
        if (!form.validateAll()) return;

        const { email, password, ...payload } = form.values;
        try {
            if (user) {
                await api.put(`/api/users/${user.id}`, payload);
            } else {
                await api.post('/api/users', { ...payload, email, password });
            }
            onSaved();
            close();
        } catch (err) {
            console.error('Error al guardar usuario:', err);
            showSaveError(form, err, 'Error al guardar usuario');
        }
    };

    return { ...form, show, isEditing: Boolean(user), openNew, openEdit, close, submit };
};
