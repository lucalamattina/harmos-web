import { render, screen } from '@testing-library/react';
import PageLoader from './PageLoader';

test('shows a spinner with an accessible loading label and no extra text', () => {
    const { container } = render(<PageLoader />);
    expect(screen.getByRole('status')).toHaveTextContent('Cargando...');
    expect(container).toHaveTextContent(/^Cargando\.\.\.$/);
});
