import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ReportFormModal from './ReportFormModal';
import api from '../../api/api';

jest.mock('../../api/api', () => ({
    __esModule: true,
    default: { post: jest.fn(), put: jest.fn() },
}));

const patients = [{ id: 1, firstName: 'Valentina', lastName: 'Ortiz' }, { id: 2, firstName: 'Mateo', lastName: 'Suárez' }];
const specialties = [{ id: 5, name: 'Psicopedagogía' }, { id: 6, name: 'Psicología' }];
const report = {
    id: 9,
    title: 'Informe trimestral',
    patient: { id: 1 },
    specialty: { id: 5, name: 'Psicopedagogía' },
    file: { filename: 'informe.pdf' },
};
const pdf = () => new File(['x'], 'informe.pdf', { type: 'application/pdf' });

const renderModal = (props = {}) => {
    const handlers = { onSaved: jest.fn(), onNotFound: jest.fn(), onHide: jest.fn() };
    render(
        <ReportFormModal
            show
            report={null}
            isAdmin
            ownSpecialty={null}
            patients={patients}
            specialties={specialties}
            {...handlers}
            {...props}
        />
    );
    return handlers;
};

const sentFields = (mock) => Object.fromEntries(mock.mock.calls[0][1].entries());

beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
});

test('new report: requires every field, file included', () => {
    renderModal();

    expect(screen.getByText('Nuevo informe')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(screen.getByText('El título es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('Seleccioná un paciente.')).toBeInTheDocument();
    expect(screen.getByText('Seleccioná una especialidad.')).toBeInTheDocument();
    expect(screen.getByText('Seleccioná un archivo.')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
});

test('new report: a therapist sends their own specialty', async () => {
    api.post.mockResolvedValue({});
    const { onSaved, onHide } = renderModal({ isAdmin: false, ownSpecialty: specialties[1] });

    expect(screen.getByDisplayValue('Psicología')).toHaveAttribute('readonly');
    fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Evaluación inicial' } });
    fireEvent.change(screen.getByLabelText('Paciente'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Archivo'), { target: { files: [pdf()] } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(onHide).toHaveBeenCalled());
    expect(api.post.mock.calls[0][0]).toBe('/api/reports');
    expect(sentFields(api.post)).toMatchObject({ title: 'Evaluación inicial', patientId: '2', specialtyId: '6' });
    expect(onSaved).toHaveBeenCalled();
});

test('edit report: file is optional and only changed fields are sent', async () => {
    api.put.mockResolvedValue({});
    const { onHide } = renderModal({ report });

    expect(screen.getByText('Editar informe')).toBeInTheDocument();
    expect(screen.getByText(/Archivo actual: informe.pdf/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Informe anual' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(onHide).toHaveBeenCalled());
    expect(api.put.mock.calls[0][0]).toBe('/api/reports/9');
    expect(sentFields(api.put)).toEqual({ title: 'Informe anual' });
});

test('edit report: asks for a change before saving', () => {
    renderModal({ report });

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(screen.getByText('Modificá al menos un campo para actualizar el informe.')).toBeInTheDocument();
    expect(api.put).not.toHaveBeenCalled();
});

test('edit report: a deleted report closes the form and tells the page', async () => {
    api.put.mockRejectedValue({ response: { status: 404, data: {} } });
    const { onHide, onNotFound } = renderModal({ report });

    fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Informe anual' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(onNotFound).toHaveBeenCalled());
    expect(onHide).toHaveBeenCalled();
});

test('new report: the specialties arriving again keep what was written', () => {
    const form = () => (
        <ReportFormModal
            show
            report={null}
            isAdmin={false}
            ownSpecialty={{ id: 5, name: 'Psicopedagogía' }}
            patients={patients}
            specialties={specialties}
            onSaved={jest.fn()}
            onNotFound={jest.fn()}
            onHide={jest.fn()}
        />
    );
    const { rerender } = render(form());
    fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Evaluación de marzo' } });
    rerender(form());
    expect(screen.getByLabelText('Título')).toHaveValue('Evaluación de marzo');
});
