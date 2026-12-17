import React from 'react';
import { act, render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import Scheduler from './Scheduler';
import { AuthContext } from '../../context/AuthContext';
import { ConfirmProvider } from '../../context/ConfirmContext';
import { createSchedule, deleteSchedule, getPatients, getSchedules, getUsers } from '../../api/api';

jest.mock('../../api/api', () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
    getSchedules: jest.fn(),
    getUsers: jest.fn(),
    getPatients: jest.fn(),
    createSchedule: jest.fn(),
    deleteSchedule: jest.fn(),
}));

// jsdom has no layout, so a slot cannot be dragged on the real calendar.
let mockCalendarProps;
jest.mock('react-big-calendar', () => ({
    ...jest.requireActual('react-big-calendar'),
    Calendar: (props) => {
        mockCalendarProps = props;
        return (
            <ul aria-label="agenda">
                {props.events.map((event) => (
                    <li key={event.id}>
                        <button type="button" onClick={() => props.onSelectEvent(event)}>
                            {props.titleAccessor(event)}
                        </button>
                    </li>
                ))}
            </ul>
        );
    },
}));

const doctor = { id: 7, name: 'Diego Sosa', email: 'diego@harmos.example.com', roles: ['DOCTOR'] };
const admin = { id: 8, name: 'Diego Admin', email: 'admin@harmos.example.com', roles: ['ADMINISTRATOR'] };
const roleless = { id: 9, name: 'Diego Sin Rol', email: 'none@harmos.example.com' };
const patient = { id: 5, firstName: 'Juan', lastName: 'Gómez' };
const schedule = {
    id: 1,
    dayOfWeek: 'TUESDAY',
    hourFrom: 10, minuteFrom: 0, hourTo: 10, minuteTo: 45,
    doctor: { id: 99, firstName: 'Sofía', lastName: 'Bianchi' },
    patient,
};
const slot = { start: new Date(2026, 11, 16, 11, 0), end: new Date(2026, 11, 16, 11, 45) };

const renderScheduler = ({ isAdmin = true } = {}) => render(
    <AuthContext.Provider value={{ isAdmin, isAuthenticated: true, currentUser: { id: 99, name: 'Sofía Bianchi' } }}>
        <ConfirmProvider>
            <Scheduler />
        </ConfirmProvider>
    </AuthContext.Provider>
);

const renderAs = async (options) => {
    renderScheduler(options);
    await screen.findByRole('list', { name: 'agenda' });
    await waitFor(() => expect(getSchedules).toHaveBeenCalledTimes(1));
};

const agenda = () => within(screen.getByRole('list', { name: 'agenda' }));
const agendaItem = async (name) => within(await screen.findByRole('list', { name: 'agenda' })).findByRole('button', { name });
const lastParams = () => getSchedules.mock.calls.at(-1)[0];
const pickResult = async (placeholder, text, option) => {
    fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value: text } });
    fireEvent.click(await screen.findByRole('button', { name: option }, { timeout: 2000 }));
};

beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
    getSchedules.mockResolvedValue([schedule]);
    getUsers.mockResolvedValue([doctor, admin, roleless]);
    getPatients.mockResolvedValue([patient]);
});

afterEach(() => {
    console.log.mockRestore();
    console.warn.mockRestore();
    console.error.mockRestore();
});

describe('Scheduler – loading', () => {
    test('places each schedule on its weekday of the current week', async () => {
        getSchedules.mockResolvedValue([
            schedule,
            { ...schedule, id: 2, dayOfWeek: 'SUNDAY', hourFrom: 9, minuteFrom: 15, hourTo: 10, minuteTo: 0 },
        ]);
        await renderAs();
        await waitFor(() => expect(mockCalendarProps.events).toHaveLength(2));

        const [tuesday, sunday] = mockCalendarProps.events;
        expect(tuesday.start.getDay()).toBe(2);
        expect([tuesday.start.getHours(), tuesday.end.getMinutes()]).toEqual([10, 45]);
        expect(sunday.start.getDay()).toBe(0);
        expect(sunday.start > tuesday.start).toBe(true);
        expect(mockCalendarProps.date.getDay()).toBe(1);
    });

    test('skips schedules with an unknown day or invalid hours', async () => {
        getSchedules.mockResolvedValue([
            { ...schedule, id: 2, dayOfWeek: 'NOPE' },
            { ...schedule, id: 3, hourFrom: undefined },
            schedule,
        ]);
        await renderAs();
        await waitFor(() => expect(mockCalendarProps.events.map(({ id }) => id)).toEqual([1]));
    });

    test('asks for the schedules once when the screen opens', async () => {
        await renderAs();
        await act(() => new Promise((resolve) => setTimeout(resolve, 300)));
        expect(getSchedules).toHaveBeenCalledTimes(1);
    });

    test.each([
        ['a failed request', () => getSchedules.mockRejectedValue(new Error('boom')), 'Error al cargar los horarios.'],
        ['a response that is not a list', () => getSchedules.mockResolvedValue({}), 'Error al cargar los horarios.'],
        ['a timeout', () => getSchedules.mockRejectedValue(new Error('Timeout: x')), 'La carga de horarios está tardando demasiado. Revisá tu conexión.'],
    ])('%s shows the error, keeps the filters and stores nothing in the browser', async (_, arrange, message) => {
        arrange();
        renderScheduler();
        expect(await screen.findByText(message)).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Buscar por nombre de paciente...')).toBeInTheDocument();
        expect(screen.queryByRole('list', { name: 'agenda' })).not.toBeInTheDocument();
        expect(console.error).toHaveBeenCalledWith(expect.stringContaining('fetchSchedules'), expect.anything());
        expect(localStorage).toHaveLength(0);
    });

    test('"Reintentar" loads the schedules again without reloading the page', async () => {
        getSchedules.mockRejectedValue(new Error('boom'));
        renderScheduler();
        fireEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
        expect(screen.getByRole('button', { name: 'Reintentando...' })).toBeDisabled();
        expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeEnabled();

        getSchedules.mockResolvedValue([schedule]);
        fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
        expect(await agendaItem('Sofía Bianchi')).toBeInTheDocument();
        expect(screen.queryByText('Error al cargar los horarios.')).not.toBeInTheDocument();
    });

    test('changing a filter after an error loads the schedules again', async () => {
        getSchedules.mockRejectedValueOnce(new Error('boom'));
        renderScheduler();
        await screen.findByText('Error al cargar los horarios.');
        fireEvent.click(screen.getByRole('button', { name: 'Solo los míos' }));
        expect(await agendaItem('Juan Gómez')).toBeInTheDocument();
    });

    test('a late response of an earlier filter does not replace the current one', async () => {
        await renderAs();
        const pending = [];
        getSchedules.mockImplementation(() => new Promise((resolve, reject) => pending.push({ resolve, reject })));
        fireEvent.click(screen.getByRole('button', { name: 'Solo los míos' }));
        fireEvent.click(screen.getAllByRole('button', { name: 'Quitar filtro de mis horarios' })[0]);
        fireEvent.click(screen.getByRole('button', { name: 'Solo los míos' }));
        await waitFor(() => expect(pending).toHaveLength(3));
        await act(async () => pending[2].resolve([{ ...schedule, id: 3 }]));
        await act(async () => pending[0].resolve([{ ...schedule, id: 1 }, { ...schedule, id: 2 }]));
        await act(async () => pending[1].reject(new Error('boom')));
        expect(mockCalendarProps.events.map(({ id }) => id)).toEqual([3]);
        expect(screen.queryByText('Error al cargar los horarios.')).not.toBeInTheDocument();
    });

    test('offline does not call the API', async () => {
        const onLine = jest.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
        renderScheduler();
        expect(await screen.findByText('Error al cargar los horarios.')).toBeInTheDocument();
        expect(getSchedules).not.toHaveBeenCalled();
        onLine.mockRestore();
    });

    test('going offline after loading fails the next filter change', async () => {
        await renderAs();
        act(() => { window.dispatchEvent(new Event('offline')); });
        fireEvent.click(screen.getByRole('button', { name: 'Solo los míos' }));
        expect(await screen.findByText('Error al cargar los horarios.')).toBeInTheDocument();
        expect(getSchedules).toHaveBeenCalledTimes(1);
    });
});

describe('Scheduler – filters', () => {
    test('picking a patient filters by id and removing the chip drops it', async () => {
        await renderAs();
        await pickResult('Buscar por nombre de paciente...', 'Juan', 'Juan Gómez');
        await waitFor(() => expect(lastParams()).toEqual({ patientId: 5 }));
        expect(getPatients.mock.calls[0][0].get('name')).toBe('Juan');
        expect(screen.getByText('Juan Gómez', { selector: '.filter-chip-label' })).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Quitar filtro de paciente' }));
        await waitFor(() => expect(lastParams()).toEqual({}));
    });

    test('a failed load with a chosen patient leaves no patient data in the browser or the log', async () => {
        await renderAs();
        getSchedules.mockRejectedValue(new Error('boom'));
        await pickResult('Buscar por nombre de paciente...', 'Juan', 'Juan Gómez');
        expect(await screen.findByText('Error al cargar los horarios.')).toBeInTheDocument();
        expect(JSON.stringify({ ...localStorage })).not.toContain('Gómez');
        expect(JSON.stringify(console.error.mock.calls)).not.toContain('Gómez');
    });

    test('picking a therapist filters by id and hides users without a role', async () => {
        await renderAs();
        await pickResult('Buscar por nombre de terapeuta...', 'Diego', 'Diego Sosa (diego@harmos.example.com)');
        await waitFor(() => expect(lastParams()).toEqual({ doctorId: 7 }));
        expect(screen.getByText('Diego Sosa', { selector: '.filter-chip-label' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Diego Sin Rol/ })).not.toBeInTheDocument();
    });

    test('"Solo los míos" replaces the chosen therapist', async () => {
        await renderAs();
        await pickResult('Buscar por nombre de terapeuta...', 'Diego', 'Diego Sosa (diego@harmos.example.com)');
        await waitFor(() => expect(lastParams()).toEqual({ doctorId: 7 }));
        fireEvent.click(screen.getByRole('button', { name: 'Solo los míos' }));
        await waitFor(() => expect(lastParams()).toEqual({ doctorId: 99 }));
        expect(screen.queryByText('Diego Sosa', { selector: '.filter-chip-label' })).not.toBeInTheDocument();

        fireEvent.click(screen.getAllByRole('button', { name: 'Quitar filtro de mis horarios' })[0]);
        await waitFor(() => expect(lastParams()).toEqual({}));
        expect(screen.getByPlaceholderText('Buscar por nombre de terapeuta...')).toHaveValue('');
    });

    test('one letter does not search', async () => {
        await renderAs();
        fireEvent.change(screen.getByPlaceholderText('Buscar por nombre de paciente...'), { target: { value: 'J' } });
        await act(() => new Promise((resolve) => setTimeout(resolve, 600)));
        expect(getPatients).not.toHaveBeenCalled();
    });

    test.each([
        ['patient', 'Buscar por nombre de paciente...', 'Juan', 'Juan Gómez', getPatients],
        ['therapist', 'Buscar por nombre de terapeuta...', 'Diego', 'Diego Sosa (diego@harmos.example.com)', getUsers],
    ])('the suggestions do not come back after picking a %s', async (_, placeholder, text, option, searchRequest) => {
        await renderAs();
        await pickResult(placeholder, text, option);
        await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
        expect(screen.queryByRole('button', { name: option })).not.toBeInTheDocument();
        expect(searchRequest).toHaveBeenCalledTimes(1);
    });

    test('typing the same name again after removing the chip searches again', async () => {
        await renderAs();
        await pickResult('Buscar por nombre de paciente...', 'Juan', 'Juan Gómez');
        fireEvent.click(screen.getByRole('button', { name: 'Quitar filtro de paciente' }));
        fireEvent.change(screen.getByPlaceholderText('Buscar por nombre de paciente...'), { target: { value: 'Juan' } });
        expect(await screen.findByRole('button', { name: 'Juan Gómez' }, { timeout: 2000 })).toBeInTheDocument();
    });

    test('a late search response does not replace the current suggestions', async () => {
        await renderAs();
        const pending = [];
        getPatients.mockImplementation(() => new Promise((resolve) => pending.push(resolve)));
        const type = (value) => fireEvent.change(screen.getByPlaceholderText('Buscar por nombre de paciente...'), { target: { value } });
        type('Ju');
        await waitFor(() => expect(pending).toHaveLength(1), { timeout: 2000 });
        type('Juan');
        await waitFor(() => expect(pending).toHaveLength(2), { timeout: 2000 });
        await act(async () => pending[1]([patient]));
        await act(async () => pending[0]([{ id: 6, firstName: 'Julia', lastName: 'Paz' }]));
        expect(screen.getByRole('button', { name: 'Juan Gómez' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Julia Paz' })).not.toBeInTheDocument();
    });

    test('the collapsed card counts and shows both chips', async () => {
        await renderAs();
        await pickResult('Buscar por nombre de paciente...', 'Juan', 'Juan Gómez');
        await pickResult('Buscar por nombre de terapeuta...', 'Diego', 'Diego Sosa (diego@harmos.example.com)');
        fireEvent.click(screen.getByRole('button', { name: 'Filtros' }));
        expect(screen.getByRole('button', { name: 'Filtros (2)' })).toBeInTheDocument();
        const summary = within(document.querySelector('.filter-card-summary'));
        expect(summary.getByText('Juan Gómez')).toBeInTheDocument();
        fireEvent.click(summary.getByRole('button', { name: 'Quitar filtro de terapeuta' }));
        await waitFor(() => expect(lastParams()).toEqual({ patientId: 5 }));
    });

    test('"Solo los míos" over a chosen therapist does not steal the focus later', async () => {
        await renderAs();
        await pickResult('Buscar por nombre de terapeuta...', 'Diego', 'Diego Sosa (diego@harmos.example.com)');
        fireEvent.click(screen.getByRole('button', { name: 'Solo los míos' }));
        expect(screen.getByRole('button', { name: 'Quitar filtro de mis horarios' })).toHaveFocus();

        const clear = screen.getByRole('button', { name: 'Limpiar filtros' });
        clear.focus();
        fireEvent.click(clear);
        expect(clear).toHaveFocus();
    });

    test.each(['Limpiar filtros', 'Solo los míos'])('"%s" drops a half-typed name', async (button) => {
        await renderAs();
        const doctorField = () => screen.getByPlaceholderText('Buscar por nombre de terapeuta...');
        fireEvent.change(doctorField(), { target: { value: 'Di' } });
        const patientField = screen.getByPlaceholderText('Buscar por nombre de paciente...');
        fireEvent.change(patientField, { target: { value: 'Ju' } });
        fireEvent.click(screen.getByRole('button', { name: button }));
        if (button === 'Solo los míos') {
            fireEvent.click(screen.getByRole('button', { name: 'Quitar filtro de mis horarios' }));
        }
        expect(doctorField()).toHaveValue('');
        expect(patientField).toHaveValue(button === 'Limpiar filtros' ? '' : 'Ju');
    });

    test('"Limpiar filtros" clears both pickers', async () => {
        await renderAs();
        await pickResult('Buscar por nombre de paciente...', 'Juan', 'Juan Gómez');
        await pickResult('Buscar por nombre de terapeuta...', 'Diego', 'Diego Sosa (diego@harmos.example.com)');
        await waitFor(() => expect(lastParams()).toEqual({ patientId: 5, doctorId: 7 }));
        fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
        await waitFor(() => expect(lastParams()).toEqual({}));
        expect(screen.getByPlaceholderText('Buscar por nombre de paciente...')).toHaveValue('');
    });
});

describe('Scheduler – details and delete', () => {
    const openDetails = async () => {
        fireEvent.click(await agenda().findByRole('button', { name: 'Sofía Bianchi' }));
        return screen.findByRole('dialog');
    };

    test('a therapist sees the details without the delete button', async () => {
        await renderAs({ isAdmin: false });
        fireEvent.click(await agenda().findByRole('button', { name: 'Juan Gómez' }));
        const dialog = await screen.findByRole('dialog');
        expect(dialog).toHaveTextContent('Terapeuta: Sofía Bianchi');
        expect(dialog).toHaveTextContent('Paciente: Juan Gómez');
        expect(dialog).toHaveTextContent('Hora: 10:00 - 10:45');
        expect(within(dialog).queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument();
    });

    const confirmDelete = async () => {
        fireEvent.click(within(await openDetails()).getByRole('button', { name: 'Eliminar' }));
        await screen.findByText('¿Seguro que querés eliminar este horario?');
        const dialog = screen.getAllByRole('dialog').find((d) => within(d).queryByText(/¿Seguro/));
        expect(within(dialog).getByText('Sofía Bianchi con Juan Gómez')).toBeInTheDocument();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar' }));
        await waitFor(() => expect(deleteSchedule).toHaveBeenCalledWith(1));
    };

    test('deleting removes the card without reloading', async () => {
        deleteSchedule.mockResolvedValue();
        await renderAs();
        await confirmDelete();
        await waitFor(() => expect(mockCalendarProps.events).toEqual([]));
        expect(getSchedules).toHaveBeenCalledTimes(1);
    });

    test.each([
        ['without detail', new Error('boom'), 'No se pudo eliminar el horario.'],
        ['with the reason of the API', { response: { status: 404, data: { error: 'El horario ya no existe.' } } }, 'El horario ya no existe.'],
    ])('a failed delete %s keeps the card and explains why', async (_, error, message) => {
        deleteSchedule.mockRejectedValue(error);
        await renderAs();
        await confirmDelete();
        expect(await screen.findByText(message)).toBeInTheDocument();
        expect(mockCalendarProps.events).toHaveLength(1);
    });
});

describe('Scheduler – new schedule', () => {
    const openForm = async () => {
        act(() => mockCalendarProps.onSelectSlot(slot));
        return screen.findByRole('dialog');
    };
    const fillForm = async () => {
        await pickResult('Buscar terapeuta por nombre...', 'Diego', 'Diego Sosa (diego@harmos.example.com)');
        await pickResult('Buscar paciente por nombre...', 'Juan', 'Juan Gómez');
    };

    test('the suggestions do not come back after picking', async () => {
        await renderAs();
        await openForm();
        await fillForm();
        await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
        expect(document.querySelector('.search-results-dropdown')).toBeNull();
    });

    test('picking a suggestion does not submit the form', async () => {
        const onSubmit = jest.fn((e) => e.preventDefault());
        document.addEventListener('submit', onSubmit);
        await renderAs();
        await openForm();
        await fillForm();
        document.removeEventListener('submit', onSubmit);
        expect(onSubmit).not.toHaveBeenCalled();
    });

    test('a therapist cannot open the form from the calendar', async () => {
        await renderAs({ isAdmin: false });
        expect(mockCalendarProps.selectable).toBe(false);
        act(() => mockCalendarProps.onSelectSlot(slot));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    test('opens with the chosen day and time and requires every field', async () => {
        await renderAs();
        const dialog = await openForm();
        expect(within(dialog).getByLabelText('Día')).toHaveDisplayValue('Miércoles');
        expect(within(dialog).getByDisplayValue('11:00')).toBeInTheDocument();
        expect(within(dialog).getByDisplayValue('11:45')).toBeInTheDocument();

        fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));
        expect(await within(dialog).findByText('Completá todos los campos: terapeuta, paciente, día y horario.')).toBeInTheDocument();
        expect(createSchedule).not.toHaveBeenCalled();
    });

    test('saving sends the edited time and adds the card without reloading', async () => {
        createSchedule.mockResolvedValue({ id: 50 });
        await renderAs();
        const dialog = await openForm();
        await fillForm();
        fireEvent.change(within(dialog).getByDisplayValue('11:00'), { target: { value: '12:15' } });
        fireEvent.change(within(dialog).getByDisplayValue('11:45'), { target: { value: '13:00' } });
        fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));

        await waitFor(() => expect(createSchedule).toHaveBeenCalledWith({
            dayOfWeek: 'WEDNESDAY',
            hourFrom: 12, minuteFrom: 15, hourTo: 13, minuteTo: 0,
            doctorUserId: 7, patientId: 5,
        }));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(mockCalendarProps.events.at(-1)).toMatchObject({
            id: 50, doctorName: 'Diego Sosa', patientName: 'Juan Gómez', scheduleTime: '12:15 - 13:00',
        });
        expect(getSchedules).toHaveBeenCalledTimes(1);
    });

    test.each([
        ['ends before it starts', '10:30', 'La hora de fin tiene que ser posterior a la de inicio.'],
        ['ends after the calendar does', '20:30', 'El horario tiene que estar entre las 08:00 y las 20:00.'],
    ])('a schedule that %s is not sent until it is fixed', async (_, end, message) => {
        createSchedule.mockResolvedValue({ id: 50 });
        await renderAs();
        const dialog = await openForm();
        await fillForm();
        fireEvent.change(within(dialog).getByDisplayValue('11:45'), { target: { value: end } });
        fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));
        expect(await within(dialog).findByText(message)).toBeInTheDocument();
        expect(createSchedule).not.toHaveBeenCalled();

        fireEvent.change(within(dialog).getByDisplayValue(end), { target: { value: '12:00' } });
        fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(createSchedule).toHaveBeenCalledTimes(1);
    });

    test('"Guardar" is disabled while saving', async () => {
        let finish;
        createSchedule.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
        await renderAs();
        const dialog = await openForm();
        await fillForm();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));
        expect(await within(dialog).findByRole('button', { name: 'Guardando...' })).toBeDisabled();
        await act(async () => finish({ id: 50 }));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    test.each([
        ['the reason of the API', { response: { status: 404, data: { error: 'No se encontró el terapeuta.' } } }, 'No se encontró el terapeuta.'],
        ['that it is a duplicate', { response: { status: 400, data: { error: 'Ya existe un horario igual: mismo terapeuta, paciente, día y hora.' } } }, 'Ya existe un horario igual: mismo terapeuta, paciente, día y hora.'],
        ['the rejected field', { response: { status: 400, data: { errors: { hourTo: 'La hora de fin no es válida.' } } } }, 'La hora de fin no es válida.'],
        ['a generic message on a server error', { response: { status: 500, data: { error: 'boom' } } }, 'Error al crear el horario. Revisá los datos.'],
        ['a generic message without connection', new Error('Network Error'), 'Error al crear el horario. Revisá los datos.'],
    ])('a failed save shows %s', async (_, error, message) => {
        createSchedule.mockRejectedValue(error);
        await renderAs();
        const dialog = await openForm();
        await fillForm();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));
        expect(await within(dialog).findByText(message)).toBeInTheDocument();
        expect(within(dialog).getByRole('button', { name: 'Guardar' })).toBeEnabled();
    });

    test('the choices are shown as chips and removing one asks for it again', async () => {
        await renderAs();
        const dialog = await openForm();
        await fillForm();
        expect(within(dialog).getByText('Diego Sosa', { selector: '.filter-chip-label' })).toBeInTheDocument();
        expect(within(dialog).getByText('Juan Gómez', { selector: '.filter-chip-label' })).toBeInTheDocument();

        fireEvent.click(within(dialog).getByRole('button', { name: 'Quitar terapeuta' }));
        expect(within(dialog).getByPlaceholderText('Buscar terapeuta por nombre...')).toHaveFocus();
        expect(within(dialog).queryByText('Diego Sosa')).not.toBeInTheDocument();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));
        expect(createSchedule).not.toHaveBeenCalled();
    });

    test('closing and opening again starts empty', async () => {
        await renderAs();
        await openForm();
        await fillForm();
        fireEvent.click(within(screen.getByRole('dialog')).getAllByRole('button', { name: 'Cerrar' }).at(-1));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        const dialog = await openForm();
        expect(within(dialog).getByPlaceholderText('Buscar terapeuta por nombre...')).toHaveValue('');
        expect(within(dialog).getByPlaceholderText('Buscar paciente por nombre...')).toHaveValue('');
        expect(dialog.querySelector('.filter-chip')).toBeNull();
    });

    test('the choices in the form do not change the filters', async () => {
        await renderAs();
        await openForm();
        await fillForm();
        expect(getSchedules).toHaveBeenCalledTimes(1);
        expect(screen.getByPlaceholderText('Buscar por nombre de terapeuta...')).toHaveValue('');
        expect(screen.getByPlaceholderText('Buscar por nombre de paciente...')).toHaveValue('');
    });

    test('the day chosen on the calendar can be changed', async () => {
        createSchedule.mockResolvedValue({ id: 50 });
        await renderAs();
        const dialog = await openForm();
        await fillForm();
        fireEvent.change(within(dialog).getByLabelText('Día'), { target: { value: 'FRIDAY' } });
        fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));
        await waitFor(() => expect(createSchedule).toHaveBeenCalledWith(expect.objectContaining({
            dayOfWeek: 'FRIDAY', hourFrom: 11, minuteFrom: 0, hourTo: 11, minuteTo: 45,
        })));
        await waitFor(() => expect(mockCalendarProps.events.at(-1).start.getDay()).toBe(5));
    });
});

describe('Scheduler – "Nuevo horario" button', () => {
    const openFromButton = async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Nuevo horario' }));
        return screen.findByRole('dialog');
    };

    test('a therapist does not see it', async () => {
        await renderAs({ isAdmin: false });
        expect(screen.queryByRole('button', { name: 'Nuevo horario' })).not.toBeInTheDocument();
    });

    test('opens the form empty, with the days of the calendar', async () => {
        await renderAs();
        const dialog = await openFromButton();
        const day = within(dialog).getByLabelText('Día');
        expect(day).toHaveDisplayValue('Elegí un día');
        expect(within(day).getAllByRole('option').slice(1).map((option) => option.textContent))
            .toEqual(['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes']);
        expect(within(dialog).getByLabelText('Hora inicio')).toHaveValue('');
        expect(within(dialog).getByLabelText('Hora fin')).toHaveValue('');
    });

    test.each(['Día', 'Hora inicio', 'Hora fin'])('does not save without "%s"', async (missing) => {
        await renderAs();
        const dialog = await openFromButton();
        await pickResult('Buscar terapeuta por nombre...', 'Diego', 'Diego Sosa (diego@harmos.example.com)');
        await pickResult('Buscar paciente por nombre...', 'Juan', 'Juan Gómez');
        Object.entries({ 'Día': 'MONDAY', 'Hora inicio': '08:00', 'Hora fin': '20:00' })
            .filter(([label]) => label !== missing)
            .forEach(([label, value]) => fireEvent.change(within(dialog).getByLabelText(label), { target: { value } }));
        fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));
        expect(await within(dialog).findByText('Completá todos los campos: terapeuta, paciente, día y horario.')).toBeInTheDocument();
        expect(createSchedule).not.toHaveBeenCalled();
    });

    test('saves the schedule and adds it to the current week', async () => {
        createSchedule.mockResolvedValue({ id: 51 });
        await renderAs();
        const dialog = await openFromButton();
        await pickResult('Buscar terapeuta por nombre...', 'Diego', 'Diego Sosa (diego@harmos.example.com)');
        await pickResult('Buscar paciente por nombre...', 'Juan', 'Juan Gómez');
        fireEvent.change(within(dialog).getByLabelText('Día'), { target: { value: 'MONDAY' } });
        fireEvent.change(within(dialog).getByLabelText('Hora inicio'), { target: { value: '08:00' } });
        fireEvent.change(within(dialog).getByLabelText('Hora fin'), { target: { value: '20:00' } });
        fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));

        await waitFor(() => expect(createSchedule).toHaveBeenCalledWith({
            dayOfWeek: 'MONDAY',
            hourFrom: 8, minuteFrom: 0, hourTo: 20, minuteTo: 0,
            doctorUserId: 7, patientId: 5,
        }));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        const created = mockCalendarProps.events.at(-1);
        expect(created).toMatchObject({ id: 51, doctorName: 'Diego Sosa', scheduleTime: '08:00 - 20:00' });
        expect(created.start.toDateString()).toBe(mockCalendarProps.date.toDateString());
    });

    test('starts empty after closing a form opened from the calendar', async () => {
        await renderAs();
        act(() => mockCalendarProps.onSelectSlot(slot));
        fireEvent.click(within(await screen.findByRole('dialog')).getAllByRole('button', { name: 'Cerrar' }).at(-1));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        const dialog = await openFromButton();
        expect(within(dialog).getByLabelText('Día')).toHaveDisplayValue('Elegí un día');
        expect(within(dialog).getByLabelText('Hora inicio')).toHaveValue('');
    });
});
