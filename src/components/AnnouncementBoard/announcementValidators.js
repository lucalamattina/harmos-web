const validateText = ({ name, min, max }) => (value) => {
    if (!value || value.trim().length === 0) return `${name} es obligatorio.`;
    if (value.trim().length < min) return `${name} debe tener al menos ${min} caracteres.`;
    if (value.length > max) return `${name} no puede exceder ${max} caracteres.`;
    return '';
};

export const TITLE_MAX_LENGTH = 230;
export const CONTENT_MAX_LENGTH = 5000;

export const announcementValidators = {
    title: validateText({ name: 'El título', min: 3, max: TITLE_MAX_LENGTH }),
    content: validateText({ name: 'El contenido', min: 10, max: CONTENT_MAX_LENGTH }),
};
