import { useState, useEffect } from 'react';

// Same breakpoint as the CSS @media (max-width: 768px) rules.
export const MOBILE_QUERY = '(max-width: 768px)';
export const MOBILE_MAX_WIDTH = 768;

// Up to this width, lists (patients, reports, admin users) are shown as cards,
// including portrait tablets. Matches the CSS @media (max-width: 991.98px) rules;
// from 992px (Bootstrap lg) up they are tables.
export const CARDS_QUERY = '(max-width: 991.98px)';
export const CARDS_MAX_WIDTH = 991.98;

const matches = (query, maxWidth) => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia) return window.matchMedia(query).matches;
    return window.innerWidth <= maxWidth;
};

// True while the window matches the max-width media query. Computed on the
// first render and updated only when crossing the breakpoint.
export const useMaxWidthQuery = (query, maxWidth) => {
    const [value, setValue] = useState(() => matches(query, maxWidth));

    useEffect(() => {
        if (!window.matchMedia) {
            const onResize = () => setValue(matches(query, maxWidth));
            window.addEventListener('resize', onResize);
            return () => window.removeEventListener('resize', onResize);
        }
        const mql = window.matchMedia(query);
        const onChange = () => setValue(mql.matches);
        onChange();
        if (mql.addEventListener) mql.addEventListener('change', onChange);
        else mql.addListener(onChange);
        return () => {
            if (mql.removeEventListener) mql.removeEventListener('change', onChange);
            else mql.removeListener(onChange);
        };
    }, [query, maxWidth]);

    return value;
};

// True on phone-sized windows (up to 768px).
export const useMobileDetection = () => useMaxWidthQuery(MOBILE_QUERY, MOBILE_MAX_WIDTH);

// True when lists are shown as cards (up to 991px).
export const useCardLayout = () => useMaxWidthQuery(CARDS_QUERY, CARDS_MAX_WIDTH);

export default useMobileDetection;
