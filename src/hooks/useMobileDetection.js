import { useState, useEffect } from 'react';

// Mismo corte que los @media (max-width: 768px) del CSS.
export const MOBILE_QUERY = '(max-width: 768px)';
export const MOBILE_MAX_WIDTH = 768;

// Hasta este ancho las listas (Pacientes, Informes, usuarios de Admin) se
// muestran como tarjetas, también en tablets en vertical. Coincide con los
// @media (max-width: 991.98px) del CSS; desde 992 px (lg de Bootstrap), tabla.
export const CARDS_QUERY = '(max-width: 991.98px)';
export const CARDS_MAX_WIDTH = 991.98;

const matches = (query, maxWidth) => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia) return window.matchMedia(query).matches;
    return window.innerWidth <= maxWidth;
};

// Devuelve true mientras la ventana cumpla el media query (max-width). Se
// calcula ya en el primer render y se actualiza solo al cruzar el corte.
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

// true si la ventana tiene ancho de celular (hasta 768 px).
export const useMobileDetection = () => useMaxWidthQuery(MOBILE_QUERY, MOBILE_MAX_WIDTH);

// true si las listas se muestran como tarjetas (hasta 991 px).
export const useCardLayout = () => useMaxWidthQuery(CARDS_QUERY, CARDS_MAX_WIDTH);

export default useMobileDetection;
