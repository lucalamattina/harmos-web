export const ERROR_TYPES = {
    NETWORK: 'NETWORK',
    API: 'API',
    TIMEOUT: 'TIMEOUT',
};

export const logError = (type, operation, error, additionalInfo = {}) => {
    const errorInfo = {
        timestamp: new Date().toISOString(),
        type,
        operation,
        error: {
            message: error?.message,
            status: error?.response?.status,
            statusText: error?.response?.statusText,
            data: error?.response?.data
        },
        additionalInfo,
        userAgent: navigator.userAgent,
        url: window.location.href
    };

    console.error(`🚨 [SCHEDULER ERROR] ${type} - ${operation}:`, errorInfo);

    try {
        const savedErrors = JSON.parse(localStorage.getItem('scheduler_errors') || '[]');
        savedErrors.push(errorInfo);
        if (savedErrors.length > 10) {
            savedErrors.shift();
        }
        localStorage.setItem('scheduler_errors', JSON.stringify(savedErrors));
    } catch (e) {
        console.warn('No se pudo guardar error en localStorage:', e);
    }
};

export const withTimeout = (promise, timeoutMs, operation) => Promise.race([
    promise,
    new Promise((_, reject) =>
        setTimeout(() => reject(new Error(`Timeout: ${operation} tardó más de ${timeoutMs}ms`)), timeoutMs)
    )
]);
