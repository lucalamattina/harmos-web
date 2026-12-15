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
    expect(screen.getByText('Corregí los errores indicados.')).toBeInTheDocument();
    expect(onHide).not.toHaveBeenCalled();
});
