import { renderHook, act } from '@testing-library/react';
import { useMobileDetection, useCardLayout, MOBILE_QUERY } from './useMobileDetection';

// Fake matchMedia. With legacy=true it only offers addListener/removeListener,
// like Safari < 14.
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

    it('returns true from the first render on a phone', () => {
        mockMatchMedia(true);
        const renders = [];
        renderHook(() => { const v = useMobileDetection(); renders.push(v); return v; });
        expect(renders[0]).toBe(true);
        expect(window.matchMedia).toHaveBeenCalledWith('(max-width: 768px)');
    });

    it('updates when crossing the breakpoint and removes the listener', () => {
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

    it('resyncs if the width changed between render and effect', () => {
        const media = mockMatchMedia(false);
        const original = window.matchMedia;
        let calls = 0;
        window.matchMedia = jest.fn((q) => { calls += 1; if (calls === 2) media.mql.matches = true; return original(q); });
        const { result } = renderHook(() => useMobileDetection());
        expect(result.current).toBe(true);
    });

    it('works with addListener/removeListener', () => {
        const media = mockMatchMedia(false, { legacy: true });
        const { result, unmount } = renderHook(() => useMobileDetection());
        act(() => media.set(true));
        expect(result.current).toBe(true);
        unmount();
        expect(media.listeners.size).toBe(0);
    });

    describe('without matchMedia', () => {
        beforeEach(() => { delete window.matchMedia; });

        it.each([[768, true], [769, false], [500, true], [1024, false]])(
            'at %ipx wide returns %s', (width, expected) => {
                window.innerWidth = width;
                const { result } = renderHook(() => useMobileDetection());
                expect(result.current).toBe(expected);
            });

        it('updates on resize and removes the listener', () => {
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
        it('uses the 991.98px breakpoint', () => {
            mockMatchMedia(true);
            const { result } = renderHook(() => useCardLayout());
            expect(result.current).toBe(true);
            expect(window.matchMedia).toHaveBeenCalledWith('(max-width: 991.98px)');
        });

        it.each([[820, true], [991, true], [992, false]])(
            'without matchMedia, at %ipx wide returns %s', (width, expected) => {
                delete window.matchMedia;
                window.innerWidth = width;
                const { result } = renderHook(() => useCardLayout());
                expect(result.current).toBe(expected);
            });
    });
});
