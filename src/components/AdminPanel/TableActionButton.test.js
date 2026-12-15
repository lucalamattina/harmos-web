import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import TableActionButton from './TableActionButton';

test('uses the tooltip as its name', () => {
    const onClick = jest.fn();
    render(<TableActionButton tooltip="Editar usuario" onClick={onClick}><svg /></TableActionButton>);

    fireEvent.click(screen.getByRole('button', { name: 'Editar usuario' }));
    expect(onClick).toHaveBeenCalledTimes(1);
});
