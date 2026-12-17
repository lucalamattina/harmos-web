import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { getPatients } from '../../api/api';
import { PatientNameFilter, patientChip } from './PersonFilters';
import { searchPatients, useNameSearch } from './useNameSearch';

jest.mock('../../api/api', () => ({
    __esModule: true,
    getPatients: jest.fn(),
    getUsers: jest.fn(),
}));

const PatientField = () => {
    const search = useNameSearch(searchPatients);
    const [selected, setSelected] = useState(null);
    return <PatientNameFilter search={search} onSelect={setSelected} chip={patientChip(selected, () => setSelected(null))} />;
};

// Needs real timers and no act: act would run the pending effects before the click.
test('picking a name as soon as it appears moves the focus to its chip', async () => {
    getPatients.mockResolvedValue([{ id: 5, firstName: 'Juan', lastName: 'Gómez' }]);
    render(<PatientField />);
    fireEvent.change(screen.getByLabelText('Paciente'), { target: { value: 'Juan' } });

    const actEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
    globalThis.IS_REACT_ACT_ENVIRONMENT = false;
    try {
        await new Promise((resolve) => {
            const observer = new MutationObserver(() => {
                const option = screen.queryByRole('button', { name: 'Juan Gómez' });
                if (!option) return;
                observer.disconnect();
                option.click();
                resolve();
            });
            observer.observe(document.body, { childList: true, subtree: true });
        });
        await waitFor(() => expect(screen.getByRole('button', { name: 'Quitar filtro de paciente' })).toHaveFocus());
    } finally {
        globalThis.IS_REACT_ACT_ENVIRONMENT = actEnvironment;
    }
});
