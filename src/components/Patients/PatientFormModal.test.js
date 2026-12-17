import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PatientFormModal from './PatientFormModal';
import api from '../../api/api';

jest.mock('../../api/api', () => ({
    __esModule: true,
    default: { post: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

const doctors = [{ id: 10, name: 'Dra. Pérez', specialty: 'Fonoaudiología' }, { id: 20, name: 'Dr. López', specialty: 'Psicología' }];

const renderModal = (props = {}) => {
    const handlers = { onSaved: jest.fn().mockResolvedValue(), onHide: jest.fn() };
    render(
        <PatientFormModal
            show
            patient={null}
            statuses={['ACTIVE', 'INACTIVE']}
            doctors={doctors}
            specialties={[]}
            doctorSearchTerm=""
            onDoctorSearchChange={() => {}}
            doctorSpecialty=""
            onDoctorSpecialtyChange={() => {}}
            {...handlers}
            {...props}
        />
    );
    return handlers;
};

const type = (placeholder, value) =>
    fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });

beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
});

test('new patient: empty form, required errors and no save', () => {
    renderModal();

    expect(screen.getByText('Nuevo paciente')).toBeInTheDocument();
    expect(screen.queryByText(/Terapeutas asignados/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('El apellido es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('El teléfono es obligatorio.')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
});

test('new patient: saves with status and chosen therapists', async () => {
    api.post.mockResolvedValue({});
    const { onSaved, onHide } = renderModal();

    type('Nombre del paciente', 'Ana');
    type('Apellido del paciente', 'García');
    type('Número de teléfono', '11-4455-1023');
    fireEvent.change(screen.getByRole('combobox', { name: 'Estado' }), { target: { value: 'INACTIVE' } });
    fireEvent.click(screen.getByText('Dr. López'));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(onHide).toHaveBeenCalled());
    expect(api.post).toHaveBeenCalledWith('/api/patients', {
        firstName: 'Ana', lastName: 'García', phone: '11-4455-1023', status: 'INACTIVE', doctorIds: [20], doctorSpecialties: [],
    });
    expect(onSaved).toHaveBeenCalled();
});

test('edit patient: loads values, removes and adds therapists', async () => {
    api.put.mockResolvedValue({});
    api.delete.mockResolvedValue({});
    api.post.mockResolvedValue({});
    const patient = { id: 1, firstName: 'Ana', lastName: 'García', phone: '1234567', status: 'ACTIVE', doctors: [doctors[0]] };
    const { onHide } = renderModal({ patient });

    expect(screen.getByText('Editar paciente')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Ana')).toBeInTheDocument();
    expect(screen.getByText('Terapeutas asignados (1)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Quitar a Dra. Pérez' }));
    fireEvent.click(screen.getByText('Dr. López'));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(onHide).toHaveBeenCalled());
    expect(api.put).toHaveBeenCalledWith('/api/patients/1', { firstName: 'Ana', lastName: 'García', phone: '1234567', status: 'ACTIVE' });
    expect(api.delete).toHaveBeenCalledWith('/api/patients/1/doctors/10');
    expect(api.post).toHaveBeenCalledWith('/api/patients/1/doctors/20');
});

test('shows server field errors and keeps the form open', async () => {
    api.post.mockRejectedValue({ response: { status: 400, data: { errors: { phone: 'Teléfono repetido' } } } });
    const { onHide } = renderModal();

    type('Nombre del paciente', 'Ana');
    type('Apellido del paciente', 'García');
    type('Número de teléfono', '11-4455-1023');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('Teléfono repetido')).toBeInTheDocument();
    expect(screen.getByText('Corregí los errores antes de continuar.')).toBeInTheDocument();
    expect(onHide).not.toHaveBeenCalled();
});

test.each([
    [{ status: 'Estado inválido' }, ['Estado inválido', 'Corregí los errores antes de continuar.']],
    [{ doctorIds: 'Terapeuta inválido' }, ['Terapeuta inválido']],
])('server errors outside the text fields are shown too', async (errors, messages) => {
    api.post.mockRejectedValue({ response: { status: 400, data: { errors } } });
    renderModal();
    type('Nombre del paciente', 'Ana');
    type('Apellido del paciente', 'García');
    type('Número de teléfono', '11-4455-1023');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText(messages[0])).toBeInTheDocument();
    messages.forEach((message) => expect(screen.getByText(message)).toBeInTheDocument());
    fireEvent.change(screen.getByRole('combobox', { name: 'Estado' }), { target: { value: 'INACTIVE' } });
    messages.forEach((message) => expect(screen.queryByText(message)).not.toBeInTheDocument());
});

test('edit patient: when some therapists fail, it says so and a retry only sends what is missing', async () => {
    const third = { id: 30, name: 'Lic. Ruiz', specialty: 'Psicología' };
    const patient = { id: 1, firstName: 'Ana', lastName: 'García', phone: '1234567', status: 'ACTIVE', doctors: [doctors[0]] };
    api.put.mockResolvedValue({});
    api.delete.mockResolvedValue({});
    api.post.mockImplementation((url) => (url.endsWith('/30') ? Promise.reject(new Error('boom')) : Promise.resolve({})));
    const { onSaved, onHide } = renderModal({ patient, doctors: [...doctors, third] });

    fireEvent.click(screen.getByRole('button', { name: 'Quitar a Dra. Pérez' }));
    fireEvent.click(screen.getByText('Dr. López'));
    fireEvent.click(screen.getByText('Lic. Ruiz'));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText(/Los datos del paciente se guardaron, pero no se pudieron actualizar todos los terapeutas/)).toBeInTheDocument();
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onHide).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Guardar' })).toBeEnabled());

    api.delete.mockClear();
    api.post.mockReset().mockResolvedValue({});
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(onHide).toHaveBeenCalled());
    expect(api.delete).not.toHaveBeenCalled();
    expect(api.post.mock.calls).toEqual([['/api/patients/1/doctors/30']]);
});

test('edit patient: a therapist added before the failure can still be taken out', async () => {
    const patient = { id: 1, firstName: 'Ana', lastName: 'García', phone: '1234567', status: 'ACTIVE', doctors: [] };
    api.put.mockResolvedValue({});
    api.delete.mockResolvedValue({});
    api.post.mockImplementation((url) => (url.endsWith('/10') ? Promise.reject(new Error('boom')) : Promise.resolve({})));
    const { onHide } = renderModal({ patient });

    fireEvent.click(screen.getByText('Dra. Pérez'));
    fireEvent.click(screen.getByText('Dr. López'));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await screen.findByText(/Los datos del paciente se guardaron/);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Guardar' })).toBeEnabled());

    fireEvent.click(screen.getByText('Dra. Pérez'));
    fireEvent.click(screen.getByText('Dr. López'));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(onHide).toHaveBeenCalled());
    expect(api.delete.mock.calls).toEqual([['/api/patients/1/doctors/20']]);
});

test('edit patient: when the patient data fails, the therapists are not touched', async () => {
    const patient = { id: 1, firstName: 'Ana', lastName: 'García', phone: '1234567', status: 'ACTIVE', doctors: [doctors[0]] };
    api.put.mockRejectedValue({ response: { status: 500, data: {} } });
    const { onSaved, onHide } = renderModal({ patient });

    fireEvent.click(screen.getByRole('button', { name: 'Quitar a Dra. Pérez' }));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('Error al guardar el paciente')).toBeInTheDocument();
    expect(api.delete).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
    expect(onHide).not.toHaveBeenCalled();
});
