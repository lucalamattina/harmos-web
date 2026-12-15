import React from 'react';
import { Modal, Button, Alert, Spinner } from 'react-bootstrap';

const ConfirmDialog = ({
    show,
    title,
    message,
    warning,
    confirmLabel = 'Eliminar',
    pendingLabel = 'Eliminando...',
    variant = 'danger',
    isPending = false,
    error,
    onConfirm,
    onCancel,
}) => (
    <Modal show={show} onHide={isPending ? undefined : onCancel} centered backdrop={isPending ? 'static' : true}>
        <Modal.Header closeButton={!isPending}>
            <Modal.Title>{title}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
            {error && <Alert variant="danger">{error}</Alert>}
            <div className="confirm-dialog-message">{message}</div>
            {warning && <Alert variant="warning" className="mt-3 mb-0">{warning}</Alert>}
        </Modal.Body>
        <Modal.Footer>
            <Button variant="secondary" onClick={onCancel} disabled={isPending}>
                Cancelar
            </Button>
            <Button variant={variant} onClick={onConfirm} disabled={isPending}>
                {isPending ? (
                    <>
                        <Spinner as="span" animation="border" size="sm" className="me-2" aria-hidden="true" />
                        {pendingLabel}
                    </>
                ) : confirmLabel}
            </Button>
        </Modal.Footer>
    </Modal>
);

export default ConfirmDialog;
