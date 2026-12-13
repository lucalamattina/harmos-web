import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import Pagination from './Pagination';
import { pageItems } from './pageItems';

describe('pageItems', () => {
    test.each([
        [0, 1, [0]],
        [0, 3, [0, 1, 2]],
        [0, 7, [0, 1, 'gap', 6]],
        [3, 7, [0, 1, 2, 3, 4, 5, 6]],
        [5, 12, [0, 'gap', 4, 5, 6, 'gap', 11]],
        [11, 12, [0, 'gap', 10, 11]],
        [0, 0, []],
    ])('page %i of %i', (page, total, expected) => {
        expect(pageItems(page, total)).toEqual(expected);
    });
});

describe('Pagination', () => {
    test('renders nothing with a single page', () => {
        const { container } = render(<Pagination page={0} totalPages={1} onChange={() => {}} />);
        expect(container).toBeEmptyDOMElement();
    });

    test('uses arrows and reports 0-based pages', () => {
        const onChange = jest.fn();
        render(<Pagination page={1} totalPages={4} onChange={onChange} />);

        expect(screen.queryByText('Anterior')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Página 2' })).toHaveAttribute('aria-current', 'page');

        fireEvent.click(screen.getByRole('button', { name: 'Página anterior' }));
        fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }));
        fireEvent.click(screen.getByRole('button', { name: 'Página 4' }));
        expect(onChange.mock.calls).toEqual([[0], [2], [3]]);
    });

    test('disables the arrows at the ends', () => {
        const { rerender } = render(<Pagination page={0} totalPages={3} onChange={() => {}} />);
        expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled();
        rerender(<Pagination page={2} totalPages={3} onChange={() => {}} />);
        expect(screen.getByRole('button', { name: 'Página siguiente' })).toBeDisabled();
    });
});
