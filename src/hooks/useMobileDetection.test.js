import { renderHook, act } from '@testing-library/react';
import { useMobileDetection, useCardLayout, MOBILE_QUERY } from './useMobileDetection';

// matchMedia falso. Con legacy=true solo ofrece addListener/removeListener,
// como Safari < 14.
const mockMatchMedia = (initial, { legacy = false } = {}) => {
    const listeners = new Set();
    const mql = { matches: initial, media: MOBILE_QUERY };
    if (legacy) {
        mql.addListener = (fn) => listeners.add(fn);
        mql.removeListener = (fn) => listeners.delete(fn);
    } else {
        mql.addEventListener = (type, fn) => { if (type === 'change') listeners.add(fn); };
        mql.removeEventListener = (type, fn) => { if (type === 'change') listeners.delete(fn); };
    }
    window.matchMedia = jest.fn(() => mql);
    return {
        mql,
        listeners,
        set: (value) => { mql.matches = value; listeners.forEach((fn) => fn()); },
    };
};

describe('useMobileDetection', () => {
    const originalMatchMedia = window.matchMedia;
    const originalWidth = window.innerWidth;
    afterEach(() => {
        window.matchMedia = originalMatchMedia;
        window.innerWidth = originalWidth;
    });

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
        act(() => media.set(false));
        expect(result.current).toBe(false);
        unmount();
        expect(media.listeners.size).toBe(0);
    });

    it('se resincroniza si el ancho cambió entre el render y el efecto', () => {
        const media = mockMatchMedia(false);
        const original = window.matchMedia;
        let calls = 0;
        window.matchMedia = jest.fn((q) => { calls += 1; if (calls === 2) media.mql.matches = true; return original(q); });
        const { result } = renderHook(() => useMobileDetection());
        expect(result.current).toBe(true);
    });

    it('funciona con addListener/removeListener', () => {
        const media = mockMatchMedia(false, { legacy: true });
        const { result, unmount } = renderHook(() => useMobileDetection());
        act(() => media.set(true));
        expect(result.current).toBe(true);
        unmount();
        expect(media.listeners.size).toBe(0);
    });

    describe('sin matchMedia', () => {
        beforeEach(() => { delete window.matchMedia; });

        it.each([[768, true], [769, false], [500, true], [1024, false]])(
            'con %ipx de ancho devuelve %s', (width, expected) => {
                window.innerWidth = width;
                const { result } = renderHook(() => useMobileDetection());
                expect(result.current).toBe(expected);
            });

        it('se actualiza con resize y limpia el listener', () => {
            window.innerWidth = 1024;
            const remove = jest.spyOn(window, 'removeEventListener');
            const { result, unmount } = renderHook(() => useMobileDetection());
            act(() => { window.innerWidth = 400; window.dispatchEvent(new Event('resize')); });
            expect(result.current).toBe(true);
            unmount();
            expect(remove).toHaveBeenCalledWith('resize', expect.any(Function));
            remove.mockRestore();
        });
    });

    describe('useCardLayout', () => {
        it('usa el corte de 991.98px', () => {
            mockMatchMedia(true);
            const { result } = renderHook(() => useCardLayout());
            expect(result.current).toBe(true);
            expect(window.matchMedia).toHaveBeenCalledWith('(max-width: 991.98px)');
        });

        it.each([[820, true], [991, true], [992, false]])(
            'sin matchMedia, con %ipx de ancho devuelve %s', (width, expected) => {
                delete window.matchMedia;
                window.innerWidth = width;
                const { result } = renderHook(() => useCardLayout());
                expect(result.current).toBe(expected);
            });
    });
});
