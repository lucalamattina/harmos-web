import { useState } from 'react';

const CARD_LABEL_KEY = 'harmos.scheduleCardLabel';

export const useCardLabel = (defaultLabel) => {
    const [storedLabel, setStoredLabel] = useState(() => {
        try {
            return localStorage.getItem(CARD_LABEL_KEY);
        } catch {
            return null;
        }
    });

    const changeLabel = (value) => {
        setStoredLabel(value);
        try {
            localStorage.setItem(CARD_LABEL_KEY, value);
        } catch {
        }
    };

    return [storedLabel || defaultLabel, changeLabel];
};
