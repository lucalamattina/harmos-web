import React, { useEffect, useRef } from 'react';
import { Form, Modal } from 'react-bootstrap';
import FormActions from './FormActions';
import FormError from '../FormError/FormError';
import ValidatedField from '../ValidatedField/ValidatedField';

const UserFormModal = ({ form, specialties }) => {
    const { values, setValue, formError, fieldProps, isEditing } = form;
    const errorRef = useRef(null);

    useEffect(() => {
        if (formError && errorRef.current) {
            errorRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }, [formError]);

    return (
        <Modal show={form.show} onHide={form.close} size="lg">
            <Modal.Header closeButton>
                <Modal.Title>{isEditing ? 'Editar usuario' : 'Nuevo usuario'}</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <Form onSubmit={form.submit}>
                    {formError && <FormError ref={errorRef}>{formError}</FormError>}

                    <ValidatedField
                        label="Nombre"
                        type="text"
                        placeholder="Nombre del usuario"
                        maxLength={50}
                        {...fieldProps('firstName')}
                    />
                    <ValidatedField
                        label="Apellido"
                        type="text"
                        placeholder="Apellido del usuario"
                        maxLength={50}
                        {...fieldProps('lastName')}
                    />
                    <ValidatedField
                        label="Email"
                        type="email"
                        placeholder="correo@ejemplo.com"
                        maxLength={100}
                        disabled={isEditing}
                        help={isEditing ? 'El email no se puede cambiar.' : undefined}
                        {...fieldProps('email')}
                    />
                    <ValidatedField
                        label="Teléfono"
                        type="tel"
                        placeholder="Número de teléfono"
                        maxLength={20}
                        help="Con código de área, por ejemplo 11-4455-1023."
                        {...fieldProps('phone')}
                    />
                    {!isEditing && (
                        <ValidatedField
                            label="Contraseña"
                            type="password"
                            placeholder="Contraseña (mínimo 8 caracteres)"
                            maxLength={50}
                            {...fieldProps('password')}
                        />
                    )}
                    <Form.Group className="mb-3">
                        <Form.Label>Especialidad</Form.Label>
                        <Form.Select value={values.specialty} onChange={(e) => setValue('specialty', e.target.value)}>
                            <option value="">Sin especialidad</option>
                            {specialties.map(spec => (
                                <option key={spec.id} value={spec.name}>{spec.name}</option>
                            ))}
                        </Form.Select>
                    </Form.Group>
                    <Form.Group className="mb-3">
                        <Form.Label>Rol</Form.Label>
                        <Form.Select value={values.roles[0]} onChange={(e) => setValue('roles', [e.target.value])}>
                            <option value="DOCTOR">Terapeuta</option>
                            <option value="ADMINISTRATOR">Administrador</option>
                        </Form.Select>
                    </Form.Group>

                    <FormActions onCancel={form.close} disabled={form.isBlocked} />
                </Form>
            </Modal.Body>
        </Modal>
    );
};

export default UserFormModal;
