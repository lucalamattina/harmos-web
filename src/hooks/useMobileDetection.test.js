import { renderHook, act } from '@testing-library/react';
import { useMobileDetection, MOBILE_QUERY } from './useMobileDetection';

const mockMatchMedia = (initial) => {
    const listeners = new Set();
    const mql = {
        matches: initial,
        media: MOBILE_QUERY,
        addEventListener: (_, fn) => listeners.add(fn),
        removeEventListener: (_, fn) => listeners.delete(fn),
    };
    window.matchMedia = jest.fn(() => mql);
    return {
        set: (value) => { mql.matches = value; listeners.forEach((fn) => fn()); },
        listeners,
    };
};

describe('useMobileDetection', () => {
    const original = window.matchMedia;
    afterEach(() => { window.matchMedia = original; });

    it('devuelve true desde el primer render en celular', () => {
        mockMatchMedia(true);
        const renders = [];
        renderHook(() => { const v = useMobileDetection(); renders.push(v); return v; });
        expect(renders[0]).toBe(true);
        expect(window.matchMedia).toHaveBeenCalledWith('(max-width: 768px)');
    });

    it('se actualiza al cruzar el corte y limpia el listener', () => {
        const media = mockMatchMedia(false);
        const { result, unmount } = renderHook(() => useMobileDetection());
        expect(result.current).toBe(false);
        act(() => media.set(true));
        expect(result.current).toBe(true);
        unmount();
        expect(media.listeners.size).toBe(0);
    });

    it('sin matchMedia usa el ancho de la ventana', () => {
        delete window.matchMedia;
        window.innerWidth = 500;
        const { result } = renderHook(() => useMobileDetection());
        expect(result.current).toBe(true);
        window.innerWidth = 1024;
    });
});
