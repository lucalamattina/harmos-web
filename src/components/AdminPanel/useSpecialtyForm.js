import { useState } from 'react';
import api from '../../api/api';
import { useValidatedForm } from '../../hooks/useValidatedForm';
import { showSaveError } from './showSaveError';
import { specialtyValidators } from './validation';

const EMPTY_SPECIALTY = { name: '', data: '' };

export const useSpecialtyForm = ({ onSaved }) => {
    const [show, setShow] = useState(false);
    const [specialty, setSpecialty] = useState(null);
    const { reset: resetForm, ...form } = useValidatedForm(EMPTY_SPECIALTY, specialtyValidators);

    const reset = () => {
        setSpecialty(null);
        resetForm();
    };

    const openNew = () => {
        reset();
        setShow(true);
    };

    const openEdit = (specialtyToEdit) => {
        setSpecialty(specialtyToEdit);
        form.setValues({ name: specialtyToEdit.name, data: specialtyToEdit.data || '' });
        setShow(true);
    };

    const close = () => {
        setShow(false);
        reset();
    };

    const submit = async (e) => {
        e.preventDefault();
        if (!form.validateAll()) return;

        try {
            if (specialty) {
                await api.put(`/api/specialties/${specialty.id}`, form.values);
            } else {
                await api.post('/api/specialties', form.values);
            }
            onSaved();
            close();
        } catch (err) {
            console.error('Error al guardar especialidad:', err);
            showSaveError(form, err, 'Error al guardar especialidad');
        }
    };

    return { ...form, show, isEditing: Boolean(specialty), openNew, openEdit, close, submit };
};
