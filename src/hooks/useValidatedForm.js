import { useCallback, useState } from 'react';

/** Form values validated on blur, then on every change, and all together on submit. */
export const useValidatedForm = (emptyValues, validators) => {
    const [values, setValues] = useState(emptyValues);
    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});
    const [formError, setFormError] = useState('');

    const validateField = (name, value) =>
        setErrors((prev) => ({ ...prev, [name]: validators[name] ? validators[name](value) : '' }));

    const setValue = (name, value) => setValues((prev) => ({ ...prev, [name]: value }));

    const touch = (names) => setTouched((prev) => ({ ...prev, ...Object.fromEntries(names.map((name) => [name, true])) }));

    const changeField = (name, value) => {
        setValue(name, value);
        if (touched[name]) validateField(name, value);
        if (formError) setFormError('');
    };

    const blurField = (name) => {
        touch([name]);
        validateField(name, values[name]);
    };

    const validateAll = () => {
        setFormError('');
        const names = Object.keys(validators);
        const newErrors = Object.fromEntries(names.map((name) => [name, validators[name](values[name])]));
        touch(names);
        setErrors(newErrors);
        if (!Object.values(newErrors).some(Boolean)) return true;
        setFormError('Corregí los errores antes de continuar.');
        return false;
    };

    const setFieldErrors = (newErrors) => {
        setErrors((prev) => ({ ...prev, ...newErrors }));
        touch(Object.keys(newErrors));
    };

    const clearFieldError = (name) => setErrors((prev) => ({ ...prev, [name]: '' }));

    const clearErrors = useCallback(() => {
        setErrors({});
        setTouched({});
        setFormError('');
    }, []);

    const reset = () => {
        setValues(emptyValues);
        clearErrors();
    };

    return {
        values,
        setValues,
        setValue,
        changeField,
        formError,
        setFormError,
        setFieldErrors,
        clearFieldError,
        validateAll,
        clearErrors,
        reset,
        isBlocked: Object.keys(errors).some((name) => touched[name] && errors[name]),
        fieldProps: (name) => ({
            value: values[name],
            error: touched[name] && errors[name] ? errors[name] : '',
            onChange: (e) => changeField(name, e.target.value),
            onBlur: () => blurField(name),
        }),
    };
};
