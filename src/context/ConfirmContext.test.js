import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ConfirmProvider, useConfirm } from './ConfirmContext';

const Trigger = ({ onConfirm }) => {
    const confirm = useConfirm();
    return (
        <button onClick={() => confirm({ title: 'Eliminar paciente', message: '¿Seguro?', onConfirm })}>
            Borrar
        </button>
    );
};

const renderTrigger = (onConfirm) =>
    render(
        <ConfirmProvider>
            <Trigger onConfirm={onConfirm} />
        </ConfirmProvider>
    );

test('runs the action and closes', async () => {
    const onConfirm = jest.fn().mockResolvedValue();
    renderTrigger(onConfirm);

    fireEvent.click(screen.getByText('Borrar'));
    expect(screen.getByText('Eliminar paciente')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(onConfirm).toHaveBeenCalledTimes(1);
});

test('cancel closes without running the action', async () => {
    const onConfirm = jest.fn();
    renderTrigger(onConfirm);

    fireEvent.click(screen.getByText('Borrar'));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(onConfirm).not.toHaveBeenCalled();
});

test('shows a pending state and keeps the dialog open on error', async () => {
    let fail;
    renderTrigger(() => new Promise((_, reject) => { fail = reject; }));

    fireEvent.click(screen.getByText('Borrar'));
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

    expect(await screen.findByText('Eliminando...')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();

    fail(new Error('No se pudo eliminar el horario.'));

    expect(await screen.findByText('No se pudo eliminar el horario.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Eliminar' })).toBeEnabled();
});
