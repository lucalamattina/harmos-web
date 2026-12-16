import React, { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { getPatients, getUsers } from '../../api/api';
import { FilterChipList } from './FilterChip';
import { DoctorNameFilter, PatientNameFilter, doctorChip, patientChip } from './PersonFilters';
import { searchDoctors, searchOwnPatients, searchPatients, useNameSearch } from './useNameSearch';

jest.mock('../../api/api', () => ({
    __esModule: true,
    getPatients: jest.fn(),
    getUsers: jest.fn(),
}));

const PLACEHOLDER = 'Buscar por nombre de paciente...';
const patient = { id: 5, firstName: 'Juan', lastName: 'Gómez' };
const doctor = { id: 7, name: 'Diego Sosa', email: 'diego@harmos.example.com', roles: ['DOCTOR'] };

const PatientField = ({ onChange }) => {
    const search = useNameSearch(searchPatients);
    const [selected, setSelected] = useState(null);
    const change = (value) => {
        setSelected(value);
        onChange(value);
    };
    return <PatientNameFilter search={search} onSelect={change} chip={patientChip(selected, () => change(null))} />;
};

const DoctorField = ({ onShowMine }) => {
    const search = useNameSearch(searchDoctors);
    return <DoctorNameFilter search={search} onSelect={() => {}} chip={null} onShowMine={onShowMine} />;
};

const type = (value) => fireEvent.change(screen.getByPlaceholderText(PLACEHOLDER), { target: { value } });
const wait = (ms) => act(async () => { jest.advanceTimersByTime(ms); });

beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    localStorage.clear();
    getPatients.mockResolvedValue([patient]);
    getUsers.mockResolvedValue([doctor]);
});

afterEach(() => jest.useRealTimers());

test('typing only suggests names and picking one selects it', async () => {
    const onChange = jest.fn();
    render(<PatientField onChange={onChange} />);

    type('Ju');
    await wait(500);
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Juan Gómez' }));
    expect(onChange).toHaveBeenCalledWith(patient);
    expect(screen.getByText('Juan Gómez')).toBeInTheDocument();
    expect(screen.queryByPlaceholderText(PLACEHOLDER)).not.toBeInTheDocument();
});

test('one letter does not search', async () => {
    render(<PatientField onChange={() => {}} />);
    type('J');
    await wait(1000);
    expect(getPatients).not.toHaveBeenCalled();
});

test('removing the chip clears the choice and leaves an empty field', async () => {
    const onChange = jest.fn();
    render(<PatientField onChange={onChange} />);
    type('Ju');
    await wait(500);
    fireEvent.click(screen.getByRole('button', { name: 'Juan Gómez' }));
    fireEvent.click(screen.getByRole('button', { name: 'Quitar filtro de paciente' }));

    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByPlaceholderText(PLACEHOLDER)).toHaveValue('');
    await wait(1000);
    expect(getPatients).toHaveBeenCalledTimes(1);
});

test('therapists are suggested with their email', async () => {
    render(<DoctorField />);
    fireEvent.change(screen.getByPlaceholderText('Buscar por nombre de terapeuta...'), { target: { value: 'Diego' } });
    await wait(500);
    expect(getUsers).toHaveBeenCalledWith({ name: 'Diego', size: 20 });
    expect(screen.getByRole('button', { name: 'Diego Sosa (diego@harmos.example.com)' })).toBeInTheDocument();
});

test('"Solo los míos" only shows when it is available', () => {
    const onShowMine = jest.fn();
    const { rerender } = render(<DoctorField />);
    expect(screen.queryByRole('button', { name: 'Solo los míos' })).not.toBeInTheDocument();
    rerender(<DoctorField onShowMine={onShowMine} />);
    fireEvent.click(screen.getByRole('button', { name: 'Solo los míos' }));
    expect(onShowMine).toHaveBeenCalledTimes(1);
});

test('own patients are searched with the id of the logged user', async () => {
    localStorage.setItem('token', `x.${btoa(JSON.stringify({ sub: '42' }))}.y`);
    await expect(searchOwnPatients({ name: 'Ju' })).resolves.toEqual([patient]);
    expect(getPatients).toHaveBeenCalledWith({ name: 'Ju', doctorId: '42', size: 20 });
});

test('without a logged user there are no own patients to suggest', async () => {
    await expect(searchOwnPatients({ name: 'Ju' })).resolves.toEqual([]);
    expect(getPatients).not.toHaveBeenCalled();
});

test('the chip list shows every chip', () => {
    render(<FilterChipList chips={[patientChip(patient, () => {}), doctorChip(doctor, () => {})]} />);
    expect(screen.getByText('Juan Gómez')).toBeInTheDocument();
    expect(screen.getByText('Diego Sosa')).toBeInTheDocument();
});
