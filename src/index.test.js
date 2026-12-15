jest.mock('./App', () => () => <p>App content</p>);

test('renders nothing on the page besides the app', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const root = document.createElement('div');
    root.id = 'root';
    document.body.appendChild(root);

    require('./index');

    expect(root).toHaveTextContent(/^App content$/);
    console.error.mockRestore();
});
