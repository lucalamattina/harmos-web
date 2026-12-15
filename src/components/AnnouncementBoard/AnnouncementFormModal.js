import React, { useState } from 'react';
import { Alert, Button, Form, Modal } from 'react-bootstrap';
import { FaExclamationCircle } from 'react-icons/fa';
import { DOC_ACCEPT_ATTR, IMG_ACCEPT_ATTR } from '../../utils/uploadValidation';
import ValidatedField from '../ValidatedField/ValidatedField';
import SpecialtiesSelect from './SpecialtiesSelect';
import { CONTENT_MAX_LENGTH, TITLE_MAX_LENGTH } from './announcementValidators';

const AttachmentsField = ({ label, accept, help, onChange, summary }) => (
    <Form.Group className="mb-3">
        <Form.Label data-optional>{label}</Form.Label>
        <Form.Control type="file" accept={accept} multiple onChange={onChange} />
        <Form.Text className="text-muted">{help}</Form.Text>
        {summary && (
            <div className="mt-2">
                <small className="text-info">{summary}</small>
            </div>
        )}
    </Form.Group>
);

const AnnouncementFormModal = ({ form }) => {
    const { values, saving, formError, fieldProps } = form;
    const [showSpecialties, setShowSpecialties] = useState(false);
    const [specialtySearch, setSpecialtySearch] = useState('');
    const imageCount = values.images.length;
    const fileCount = values.files.length;
    const submit = (e) => {
        e.preventDefault();
        form.save();
    };

    return (
        <Modal show={form.show} onHide={saving ? undefined : form.close} size="lg">
            <Modal.Header closeButton>
                <Modal.Title>{form.isEditing ? 'Editar anuncio' : 'Nuevo anuncio'}</Modal.Title>
            </Modal.Header>
            <Form onSubmit={submit}>
                <Modal.Body>
                    <ValidatedField
                        label="Título"
                        type="text"
                        placeholder="Título del anuncio"
                        maxLength={TITLE_MAX_LENGTH}
                        {...fieldProps('title')}
                    />
                    <ValidatedField
                        label="Contenido"
                        as="textarea"
                        rows={4}
                        placeholder="Escribí el contenido del anuncio..."
                        maxLength={CONTENT_MAX_LENGTH}
                        {...fieldProps('content')}
                    />
                    <Form.Group className="mb-3">
                        <Form.Label data-optional>Especialidades</Form.Label>
                        <SpecialtiesSelect
                            specialties={form.specialties}
                            selected={values.specialties}
                            onToggle={form.toggleSpecialty}
                            onChooseAll={form.chooseAllSpecialties}
                            open={showSpecialties}
                            onToggleOpen={() => setShowSpecialties(!showSpecialties)}
                            searchTerm={specialtySearch}
                            onSearch={setSpecialtySearch}
                        />
                    </Form.Group>
                    <AttachmentsField
                        key={`images-${form.fileInputsKey}`}
                        label="Imágenes"
                        accept={IMG_ACCEPT_ATTR}
                        help="Formatos permitidos: JPG, PNG, GIF. Tamaño máximo: 5MB por imagen. Podés elegir varias imágenes."
                        onChange={form.changeImages}
                        summary={imageCount > 0 && (
                            <>{imageCount} imagen{imageCount > 1 ? 'es' : ''} seleccionada{imageCount > 1 ? 's' : ''}</>
                        )}
                    />
                    <AttachmentsField
                        key={`files-${form.fileInputsKey}`}
                        label="Archivos adjuntos"
                        accept={DOC_ACCEPT_ATTR}
                        help="Podés adjuntar documentos, PDF, etc. Tamaño máximo: 10MB por archivo."
                        onChange={form.changeFiles}
                        summary={fileCount > 0 && (
                            <>{fileCount} archivo{fileCount > 1 ? 's' : ''} seleccionado{fileCount > 1 ? 's' : ''}</>
                        )}
                    />

                    {formError && (
                        <Alert variant="danger" className="d-flex align-items-center">
                            <FaExclamationCircle className="me-2" />
                            <div style={{ whiteSpace: 'pre-line' }}>{formError}</div>
                        </Alert>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={form.close} disabled={saving}>
                        {form.savedWithIssues ? 'Cerrar' : 'Cancelar'}
                    </Button>
                    <Button variant="primary" type="submit" disabled={saving || form.isBlocked}>
                        {saving ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                Guardando...
                            </>
                        ) : (
                            'Guardar'
                        )}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default AnnouncementFormModal;
