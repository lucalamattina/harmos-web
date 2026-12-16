import { act } from '@testing-library/react';

jest.mock('./App', () => () => <p>App content</p>);

test('renders nothing on the page besides the app, without React warnings', () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const root = document.createElement('div');
    root.id = 'root';
    document.body.appendChild(root);

    act(() => { require('./index'); });

    expect(root).toHaveTextContent(/^App content$/);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
});
