const isBlank = (value) => !value || value.trim().length === 0;

const validateLength = (value, { required, minMessage, max, field }) => {
    if (isBlank(value)) return required;
    if (value.trim().length < 2) return minMessage;
    if (value.length > max) return `${field} no puede exceder ${max} caracteres.`;
    return '';
};

const validateEmail = (value) => {
    if (isBlank(value)) return 'El email es obligatorio.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Ingresá un email válido.';
    if (value.length > 100) return 'El email no puede exceder 100 caracteres.';
    return '';
};

const validatePhone = (value) => {
    if (isBlank(value)) return 'El teléfono es obligatorio.';
    if (!/^[\d\s\-()+]{7,20}$/.test(value.trim())) return 'Ingresá un número de teléfono válido (7-20 dígitos).';
    return '';
};

const validatePassword = (value) => {
    if (isBlank(value)) return 'La contraseña es obligatoria.';
    if (value.length < 6) return 'La contraseña debe tener al menos 6 caracteres.';
    if (value.length > 50) return 'La contraseña no puede exceder 50 caracteres.';
    return '';
};

const editUserValidators = {
    firstName: (value) => validateLength(value, {
        required: 'El nombre es obligatorio.',
        minMessage: 'El nombre debe tener al menos 2 caracteres.',
        max: 50,
        field: 'El nombre',
    }),
    lastName: (value) => validateLength(value, {
        required: 'El apellido es obligatorio.',
        minMessage: 'El apellido debe tener al menos 2 caracteres.',
        max: 50,
        field: 'El apellido',
    }),
    email: validateEmail,
    phone: validatePhone,
};

export const userValidators = (isEditing) =>
    isEditing ? editUserValidators : { ...editUserValidators, password: validatePassword };

export const specialtyValidators = {
    name: (value) => validateLength(value, {
        required: 'El nombre de la especialidad es obligatorio.',
        minMessage: 'El nombre debe tener al menos 2 caracteres.',
        max: 100,
        field: 'El nombre',
    }),
    data: (value) => (value && value.length > 500 ? 'La descripción no puede exceder 500 caracteres.' : ''),
};
