import { useEffect, useState } from 'react';
import api from '../../api/api';
import { useValidatedForm } from '../../hooks/useValidatedForm';
import { parseApiError, PERMISSION_DENIED_MESSAGE } from '../../utils/apiErrors';
import { getTokenUserId } from '../../utils/auth';
import { ALLOWED_DOCUMENT_TYPES, validateFiles } from '../../utils/uploadValidation';
import { announcementValidators } from './announcementValidators';

const EMPTY_ANNOUNCEMENT = { title: '', content: '', specialties: [], images: [], files: [] };

const uploadAttachments = async (announcementId, { images, files }) => {
    const formData = new FormData();
    images.forEach((image) => formData.append('images', image));
    files.forEach((file) => formData.append('files', file));
    // Unset Content-Type so axios sets multipart/form-data with its boundary.
    const response = await api.post(`/api/announcements/${announcementId}/files`, formData, {
        headers: { 'Content-Type': undefined },
    });
    return response.data;
};

export const useAnnouncementForm = ({ fetchAnnouncements }) => {
    const [show, setShow] = useState(false);
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [specialties, setSpecialties] = useState([]);
    const {
        values, setValues, setValue, setFieldErrors, setFormError, validateAll, clearErrors, reset, ...form
    } = useValidatedForm(EMPTY_ANNOUNCEMENT, announcementValidators);

    useEffect(() => {
        if (show) {
            api.get('/api/specialties')
                .then(res => setSpecialties(res.data))
                .catch(() => setSpecialties([]));
        }
    }, [show]);

    const openNew = () => {
        if (editing) {
            setEditing(null);
            reset();
        }
        setShow(true);
    };

    const openEdit = (announcement) => {
        setEditing(announcement);
        setValues({
            title: announcement.title,
            content: announcement.content,
            specialties: announcement.specialties || [],
            images: [],
            files: [],
        });
        clearErrors();
        setShow(true);
    };

    const close = () => {
        setShow(false);
        clearErrors();
    };

    const toggleSpecialty = (id) => {
        const selected = values.specialties;
        setValue('specialties', selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id]);
    };

    const changeImages = (e) => setValue('images', Array.from(e.target.files));

    const changeFiles = (e) => {
        const picked = Array.from(e.target.files);
        const errors = validateFiles(picked, ALLOWED_DOCUMENT_TYPES);
        if (errors.length === 0) {
            setValue('files', picked);
            return;
        }
        setFormError(`Algunos archivos no son válidos y no fueron adjuntados:\n${errors.join('\n')}`);
        setValue('files', picked.filter((file) => !errors.some((message) => message.startsWith(`${file.name}: `))));
        // Reset the input so the same file can be picked again.
        e.target.value = '';
    };

    const saveAnnouncement = async () => {
        if (!getTokenUserId()) throw new Error('No se pudo obtener el ID del usuario');

        const payload = {
            title: values.title,
            content: values.content,
            specialties: specialties.filter(({ id }) => values.specialties.includes(id)).map(({ name }) => name),
        };
        if (editing) {
            await api.put(`/api/announcements/${editing.id}`, payload);
            return editing.id;
        }
        const response = await api.post('/api/announcements', payload);
        return response.data.id;
    };

    const handleSaveError = async (err) => {
        const { fieldErrors, message, status } = parseApiError(err, 'Error al guardar el anuncio');
        if (status === 403) {
            setFormError(PERMISSION_DENIED_MESSAGE);
        } else if (status === 404) {
            setFormError('El anuncio ya no existe.');
            await fetchAnnouncements();
        } else if (status === 400 && Object.keys(fieldErrors).length > 0) {
            const { title, content, ...others } = fieldErrors;
            setFieldErrors({ ...(title && { title }), ...(content && { content }) });
            setFormError(Object.entries(others).map(([name, error]) => `${name}: ${error}`).join('\n'));
        } else {
            setFormError(`Error al guardar el anuncio: ${message}`);
        }
        console.error('Error details:', err.response?.data);
    };

    const save = async () => {
        if (!validateAll()) return;

        setSaving(true);
        try {
            const announcementId = await saveAnnouncement();

            if (announcementId && (values.images.length > 0 || values.files.length > 0)) {
                const result = await uploadAttachments(announcementId, values);
                if (result?.errors?.length > 0) {
                    setFormError(`Anuncio guardado correctamente, pero hubo problemas con algunos archivos:\n${result.errors.join('\n')}`);
                }
                if (result?.uploaded === 0) {
                    console.error('❌ No se subió ningún archivo');
                }
            }

            await fetchAnnouncements();
            setShow(false);
            setEditing(null);
            reset();
        } catch (err) {
            await handleSaveError(err);
        } finally {
            setSaving(false);
        }
    };

    return {
        ...form,
        values,
        show,
        isEditing: Boolean(editing),
        saving,
        specialties,
        openNew,
        openEdit,
        close,
        toggleSpecialty,
        changeImages,
        changeFiles,
        save,
    };
};
