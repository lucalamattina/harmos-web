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

test('spaces do not count as letters', async () => {
    render(<PatientField onChange={() => {}} />);
    for (const value of ['  ', 'J ']) {
        type(value);
        await wait(1000);
    }
    expect(getPatients).not.toHaveBeenCalled();
});

test('suggestions of an earlier name cannot be picked while searching another', async () => {
    render(<PatientField onChange={() => {}} />);
    type('Ju');
    await wait(500);
    type('Ma');
    expect(screen.queryByRole('button', { name: 'Juan Gómez' })).not.toBeInTheDocument();
    expect(screen.getByText('Buscando...')).toBeInTheDocument();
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

test('says it is searching and then that there are no results', async () => {
    getPatients.mockResolvedValue([]);
    render(<PatientField onChange={() => {}} />);
    type('Xy');
    expect(screen.getByText('Buscando...')).toBeInTheDocument();
    await wait(500);
    expect(screen.getByText('Sin resultados')).toBeInTheDocument();
    expect(screen.queryByText('Buscando...')).not.toBeInTheDocument();
});

test('a failed search shows an error and the next one that works replaces it', async () => {
    getPatients.mockRejectedValueOnce(new Error('boom'));
    render(<PatientField onChange={() => {}} />);
    type('Ju');
    await wait(500);
    expect(screen.getByText('No se pudo buscar. Probá de nuevo.')).toBeInTheDocument();
    expect(screen.queryByText('Sin resultados')).not.toBeInTheDocument();

    type('Jua');
    await wait(500);
    expect(screen.getByRole('button', { name: 'Juan Gómez' })).toBeInTheDocument();
});

test.each([
    ['Escape', () => fireEvent.keyDown(screen.getByPlaceholderText(PLACEHOLDER), { key: 'Escape' })],
    ['a click outside', () => fireEvent.mouseDown(document.body)],
    ['focus on another control', () => act(() => screen.getByRole('button', { name: 'Otro' }).focus())],
])('%s closes the suggestions, and typing opens them again', async (_, close) => {
    render(<><PatientField onChange={() => {}} /><button type="button">Otro</button></>);
    type('Ju');
    await wait(500);
    expect(screen.getByRole('button', { name: 'Juan Gómez' })).toBeInTheDocument();
    close();
    expect(screen.queryByRole('button', { name: 'Juan Gómez' })).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText(PLACEHOLDER)).toHaveValue('Ju');

    type('Jua');
    await wait(500);
    expect(screen.getByRole('button', { name: 'Juan Gómez' })).toBeInTheDocument();
});

test('focus moves to the chip after picking and back to the field after removing it', async () => {
    render(<PatientField onChange={() => {}} />);
    type('Ju');
    await wait(500);
    fireEvent.click(screen.getByRole('button', { name: 'Juan Gómez' }));
    const remove = screen.getByRole('button', { name: 'Quitar filtro de paciente' });
    expect(remove).toHaveFocus();
    fireEvent.click(remove);
    expect(screen.getByPlaceholderText(PLACEHOLDER)).toHaveFocus();
});

test('the field does not take the focus when the screen opens', () => {
    render(<PatientField onChange={() => {}} />);
    expect(screen.getByPlaceholderText(PLACEHOLDER)).not.toHaveFocus();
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
    expect(getPatients.mock.calls[0][0].toString())
        .toBe('name=Ju&doctorId=42&size=20&sort=lastName%2Casc&sort=firstName%2Casc');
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
