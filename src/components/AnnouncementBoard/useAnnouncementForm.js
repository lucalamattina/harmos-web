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

const coversAll = (chosen, specialties) =>
    specialties.length > 0 && specialties.every(({ id }) => chosen.some((specialty) => specialty.id === id));

export const useAnnouncementForm = ({ fetchAnnouncements }) => {
    const [show, setShow] = useState(false);
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [savedWithIssues, setSavedWithIssues] = useState(false);
    const [fileInputsKey, setFileInputsKey] = useState(0);
    const [specialties, setSpecialties] = useState([]);
    const {
        values, setValues, setValue, setFieldErrors, setFormError, validateAll, clearErrors, reset, ...form
    } = useValidatedForm(EMPTY_ANNOUNCEMENT, announcementValidators);

    useEffect(() => {
        if (show) {
            api.get('/api/specialties')
                .then(({ data }) => {
                    setSpecialties(data);
                    setValues((prev) => (coversAll(prev.specialties, data) ? { ...prev, specialties: [] } : prev));
                })
                .catch(() => setSpecialties([]));
        }
    }, [show, setValues]);

    const openNew = () => {
        if (editing) {
            setEditing(null);
            reset();
        }
        setSavedWithIssues(false);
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
        setSavedWithIssues(false);
        setShow(true);
    };

    const close = () => {
        setShow(false);
        clearErrors();
    };

    const toggleSpecialty = (specialty) => {
        const others = values.specialties.filter(({ id }) => id !== specialty.id);
        setValue('specialties', others.length < values.specialties.length ? others : [...others, specialty]);
    };

    const chooseAllSpecialties = () => setValue('specialties', []);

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
            specialties: values.specialties.map(({ name }) => name),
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

    const keepOpenAfterSaving = async (announcementId, message) => {
        setEditing({ id: announcementId });
        setSavedWithIssues(true);
        setFormError(message);
        await fetchAnnouncements();
    };

    const clearAttachments = () => {
        setValues((prev) => ({ ...prev, images: [], files: [] }));
        setFileInputsKey((key) => key + 1);
    };

    const save = async () => {
        if (saving || !validateAll()) return;

        setSaving(true);
        try {
            const announcementId = await saveAnnouncement();

            if (announcementId && (values.images.length > 0 || values.files.length > 0)) {
                let result;
                try {
                    result = await uploadAttachments(announcementId, values);
                } catch (err) {
                    const { message, status } = parseApiError(err, 'no hubo respuesta del servidor');
                    if (status === 404) throw err;
                    await keepOpenAfterSaving(announcementId, `El anuncio se guardó, pero no se pudieron subir los archivos: ${message}\nTocá "Guardar" para reintentar.`);
                    return;
                }
                if (result?.errors?.length > 0) {
                    clearAttachments();
                    await keepOpenAfterSaving(announcementId, `El anuncio se guardó, pero estos archivos no se pudieron subir:\n${result.errors.join('\n')}\nSi querés, volvé a elegirlos y tocá "Guardar".`);
                    return;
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
        savedWithIssues,
        fileInputsKey,
        specialties,
        openNew,
        openEdit,
        close,
        toggleSpecialty,
        chooseAllSpecialties,
        changeImages,
        changeFiles,
        save,
    };
};
