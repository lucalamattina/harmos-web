import { useState, useEffect } from 'react';

// Mismo corte que los @media (max-width: 768px) del CSS.
export const MOBILE_QUERY = '(max-width: 768px)';

const matches = () => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia) return window.matchMedia(MOBILE_QUERY).matches;
    return window.innerWidth <= 768;
};

// Devuelve true si la ventana tiene ancho de celular. Se calcula ya en el
// primer render, para que en celular no se dibuje primero la versión de
// escritorio, y se actualiza solo cuando se cruza el corte.
export const useMobileDetection = () => {
    const [isMobile, setIsMobile] = useState(matches);

    useEffect(() => {
        if (!window.matchMedia) {
            const onResize = () => setIsMobile(matches());
            window.addEventListener('resize', onResize);
            return () => window.removeEventListener('resize', onResize);
        }
        const mql = window.matchMedia(MOBILE_QUERY);
        const onChange = () => setIsMobile(mql.matches);
        onChange();
        if (mql.addEventListener) mql.addEventListener('change', onChange);
        else mql.addListener(onChange);
        return () => {
            if (mql.removeEventListener) mql.removeEventListener('change', onChange);
            else mql.removeListener(onChange);
        };
    }, []);

    return isMobile;
};

export default useMobileDetection;
