import { render, screen, fireEvent } from '@testing-library/react';
import FilterCard, { FilterField } from './FilterCard';

const renderCard = (props = {}) => {
    const handlers = { onToggle: jest.fn(), onClear: jest.fn() };
    render(
        <FilterCard expanded={false} activeCount={2} summary={<span>Mis pacientes</span>} {...handlers} {...props}>
            <FilterField><label htmlFor="name">Nombre</label><input id="name" /></FilterField>
        </FilterCard>
    );
    return handlers;
};

test('collapsed, it shows the active filter count and the summary', () => {
    renderCard();
    expect(screen.getByRole('button', { name: /Filtros \(2\)/ })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('Mis pacientes')).toBeInTheDocument();
});

test('expanded, it hides the count and the summary', () => {
    renderCard({ expanded: true });
    expect(screen.getByRole('button', { name: 'Filtros' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.queryByText('Mis pacientes')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Nombre')).toBeInTheDocument();
});

test('toggle and clear call their handlers', () => {
    const { onToggle, onClear } = renderCard();
    fireEvent.click(screen.getByRole('button', { name: /Filtros/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(onToggle).toHaveBeenCalled();
    expect(onClear).toHaveBeenCalled();
});

test('fields take two columns on tablet and four on desktop by default', () => {
    renderCard({ expanded: true });
    expect(screen.getByLabelText('Nombre').closest('.col-12')).toHaveClass('col-md-6', 'col-lg-3');
});
