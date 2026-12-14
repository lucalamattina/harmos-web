/**
 * Formats a date in the local time zone.
 */
export const formatDate = (dateString, options = {}) => {
    if (!dateString) {
        return 'Fecha no disponible';
    }

    try {
        let date;
        
        if (typeof dateString === 'string') {
            if (dateString.includes('Z')) {
                date = new Date(dateString);
            } 
            // Without Z or an offset, the backend sends Argentina local time
            else if (dateString.includes('T') && !dateString.includes('+') && !dateString.includes('-', 10)) {
                date = new Date(dateString);
            } 
            else {
                date = new Date(dateString);
            }
        } else {
            date = new Date(dateString);
        }

        if (isNaN(date.getTime())) {
            return 'Fecha no válida';
        }

        const defaultOptions = {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        };

        const formatOptions = { ...defaultOptions, ...options };

        return date.toLocaleString('es-AR', formatOptions);
    } catch (err) {
        return 'Fecha no válida';
    }
};

/**
 * Formats only the date part, without the time.
 */
export const formatDateOnly = (dateString) => {
    return formatDate(dateString, {
        hour: undefined,
        minute: undefined
    });
};

/**
 * Formats a compact date and short time.
 */
export const formatDateCompact = (dateString) => {
    return formatDate(dateString, {
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
    });
};

/**
 * Formats a numeric date (12/12/2026) for table cells.
 */
export const formatNumericDate = (dateString) => {
    return formatDate(dateString, {
        day: '2-digit',
        month: '2-digit',
        hour: undefined,
        minute: undefined
    });
};

export const formatShortDate = (dateString) => {
    return formatDate(dateString, {
        month: 'short',
        hour: undefined,
        minute: undefined
    });
};

/**
 * Formats a date for lists: relative up to a week old, numeric date otherwise.
 */
export const formatRelativeDate = (dateString) => {
    if (!dateString) {
        return 'Fecha no disponible';
    }

    try {
        const date = new Date(dateString);
        
        if (isNaN(date.getTime())) {
            return 'Fecha no válida';
        }

        const now = new Date();
        const diffInMilliseconds = now - date;
        const diffInMinutes = Math.floor(diffInMilliseconds / (1000 * 60));
        const diffInHours = Math.floor(diffInMinutes / 60);
        const diffInDays = Math.floor(diffInHours / 24);

        if (diffInMinutes < 1) {
            return 'Hace un momento';
        } else if (diffInMinutes < 60) {
            return `Hace ${diffInMinutes} minuto${diffInMinutes > 1 ? 's' : ''}`;
        } else if (diffInHours < 24) {
            return `Hace ${diffInHours} hora${diffInHours > 1 ? 's' : ''}`;
        } else if (diffInDays < 7) {
            return `Hace ${diffInDays} día${diffInDays > 1 ? 's' : ''}`;
        } else {
            return formatNumericDate(dateString);
        }
    } catch (err) {
        return 'Fecha no válida';
    }
};

/**
 * Converts a date to an ISO string in local time (without the trailing Z).
 */
export const toLocalISOString = (date) => {
    const offset = date.getTimezoneOffset();
    const localDate = new Date(date.getTime() - (offset * 60 * 1000));
    return localDate.toISOString().slice(0, -1);
}; 