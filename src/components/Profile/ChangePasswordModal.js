import React, { useState } from 'react';
import { Button, Form, Modal, Spinner } from 'react-bootstrap';
import api from '../../api/api';
import { useValidatedForm } from '../../hooks/useValidatedForm';
import { showSaveError } from '../../utils/showSaveError';
import { changePasswordValidators } from '../../utils/validators';
import FormError from '../FormError/FormError';
import PasswordRequirements from '../PasswordRequirements/PasswordRequirements';
import ValidatedField from '../ValidatedField/ValidatedField';

const EMPTY_VALUES = { currentPassword: '', newPassword: '', confirmPassword: '' };

const ChangePasswordModal = ({ onHide, onChanged }) => {
    const form = useValidatedForm(EMPTY_VALUES, changePasswordValidators);
    const { values, formError, fieldProps } = form;
    const [saving, setSaving] = useState(false);
    const newPassword = fieldProps('newPassword');

    const submit = async (e) => {
        e.preventDefault();
        if (!form.validateAll()) return;
        if (values.newPassword !== values.confirmPassword) {
            form.setFieldErrors({ confirmPassword: 'Las contraseñas no coinciden.' });
            return;
        }

        setSaving(true);
        try {
            await api.post('/api/users/me/password', {
                currentPassword: values.currentPassword,
                newPassword: values.newPassword,
            });
            onChanged();
        } catch (err) {
            showSaveError(form, err, 'No se pudo cambiar la contraseña. Probá de nuevo en unos minutos.');
            setSaving(false);
        }
    };

    return (
        <Modal show onHide={saving ? undefined : onHide}>
            <Modal.Header closeButton>
                <Modal.Title>Cambiar contraseña</Modal.Title>
            </Modal.Header>
            <Form onSubmit={submit}>
                <Modal.Body>
                    <ValidatedField
                        controlId="current-password"
                        label="Contraseña actual"
                        type="password"
                        autoComplete="current-password"
                        {...fieldProps('currentPassword')}
                    />
                    <ValidatedField
                        controlId="new-password"
                        className=""
                        label="Contraseña nueva"
                        type="password"
                        autoComplete="new-password"
                        aria-describedby="new-password-requirements"
                        {...newPassword}
                        onChange={(e) => {
                            newPassword.onChange(e);
                            form.clearFieldError('confirmPassword');
                        }}
                    />
                    <PasswordRequirements
                        id="new-password-requirements"
                        password={values.newPassword}
                        showMissing={Boolean(newPassword.error)}
                    />
                    <ValidatedField
                        controlId="confirm-password"
                        className="mt-3"
                        label="Repetir contraseña nueva"
                        type="password"
                        autoComplete="new-password"
                        {...fieldProps('confirmPassword')}
                    />
                    {formError && <FormError className="mt-3">{formError}</FormError>}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={saving}>
                        Cancelar
                    </Button>
                    <Button variant="primary" type="submit" disabled={saving || form.isBlocked}>
                        {saving ? <><Spinner as="span" animation="border" size="sm" className="me-2" />Guardando...</> : 'Guardar'}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default ChangePasswordModal;
