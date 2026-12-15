import { apiErrorMessage, parseApiError } from '../../utils/apiErrors';

export const showSaveError = (form, err, fallback) => {
    const { fieldErrors } = parseApiError(err);
    const known = Object.entries(fieldErrors).filter(([name]) => name in form.values);
    form.setFieldErrors(Object.fromEntries(known));
    form.setFormError(known.length > 0 ? 'Corregí los errores antes de continuar.' : apiErrorMessage(err, fallback));
};
