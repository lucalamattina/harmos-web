const isBlank = (value) => !value || value.trim().length === 0;

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export const required = (message) => (value) => (value ? '' : message);

export const textValidator = ({ name, min, max, requiredMessage = `${name} es obligatorio.` }) => (value) => {
    if (isBlank(value)) return requiredMessage;
    if (value.trim().length < min) return `${name} debe tener al menos ${min} caracteres.`;
    if (value.length > max) return `${name} no puede exceder ${max} caracteres.`;
    return '';
};

export const PERSON_NAME_MAX_LENGTH = 50;

export const personValidators = {
    firstName: textValidator({ name: 'El nombre', min: 2, max: PERSON_NAME_MAX_LENGTH }),
    lastName: textValidator({ name: 'El apellido', min: 2, max: PERSON_NAME_MAX_LENGTH }),
    phone: (value) => {
        if (isBlank(value)) return 'El teléfono es obligatorio.';
        if (!/^[\d\s\-()+]{7,20}$/.test(value.trim())) return 'Ingresá un número de teléfono válido (7-20 dígitos).';
        return '';
    },
};

const validateEmail = (value) => {
    if (isBlank(value)) return 'El email es obligatorio.';
    if (!isEmail(value)) return 'Ingresá un email válido.';
    if (value.length > 100) return 'El email no puede exceder 100 caracteres.';
    return '';
};

const validatePassword = (value) => {
    if (isBlank(value)) return 'La contraseña es obligatoria.';
    if (value.length < 8) return 'La contraseña debe tener al menos 8 caracteres.';
    if (value.length > 50) return 'La contraseña no puede exceder 50 caracteres.';
    return '';
};

export const userValidators = (isEditing) =>
    isEditing ? personValidators : { ...personValidators, email: validateEmail, password: validatePassword };

export const specialtyValidators = {
    name: textValidator({
        name: 'El nombre',
        min: 2,
        max: 100,
        requiredMessage: 'El nombre de la especialidad es obligatorio.',
    }),
};

export const ANNOUNCEMENT_TITLE_MAX_LENGTH = 230;
export const ANNOUNCEMENT_CONTENT_MAX_LENGTH = 5000;

export const announcementValidators = {
    title: textValidator({ name: 'El título', min: 3, max: ANNOUNCEMENT_TITLE_MAX_LENGTH }),
    content: textValidator({ name: 'El contenido', min: 10, max: ANNOUNCEMENT_CONTENT_MAX_LENGTH }),
};

export const loginValidators = {
    email: (value) => (isEmail(value) ? '' : 'Ingresá un correo electrónico válido.'),
    password: required('La contraseña es obligatoria.'),
};

export const PASSWORD_REQUIREMENTS = [
    { label: 'Al menos 8 caracteres', test: (value) => value.length >= 8 },
    { label: 'Al menos 1 letra minúscula', test: (value) => /[a-z]/.test(value) },
    { label: 'Al menos 1 letra mayúscula', test: (value) => /[A-Z]/.test(value) },
    { label: 'Al menos 1 número', test: (value) => /[0-9]/.test(value) },
];

export const meetsPasswordRequirements = (value) => PASSWORD_REQUIREMENTS.every(({ test }) => test(value));

export const changePasswordValidators = {
    currentPassword: required('Ingresá tu contraseña actual.'),
    newPassword: (value) => (meetsPasswordRequirements(value) ? '' : 'La contraseña no cumple todos los requisitos.'),
    confirmPassword: required('Repetí la contraseña nueva.'),
};
