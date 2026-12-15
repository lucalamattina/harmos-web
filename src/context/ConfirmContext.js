import React, { createContext, useCallback, useContext, useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog/ConfirmDialog';

const ConfirmContext = createContext(null);

const DEFAULT_ERROR = 'No se pudo completar la acción. Probá de nuevo.';

export const ConfirmProvider = ({ children }) => {
    const [request, setRequest] = useState(null);
    const [show, setShow] = useState(false);
    const [isPending, setIsPending] = useState(false);
    const [error, setError] = useState('');

    const confirm = useCallback((options) => {
        setError('');
        setIsPending(false);
        setRequest(options);
        setShow(true);
    }, []);

    const close = () => setShow(false);

    const handleConfirm = async () => {
        setIsPending(true);
        setError('');
        try {
            await request.onConfirm?.();
            close();
        } catch (err) {
            setError(err?.message || DEFAULT_ERROR);
        } finally {
            setIsPending(false);
        }
    };

    const { onConfirm, ...dialogProps } = request || {};

    return (
        <ConfirmContext.Provider value={confirm}>
            {children}
            <ConfirmDialog
                {...dialogProps}
                show={show}
                isPending={isPending}
                error={error}
                onConfirm={handleConfirm}
                onCancel={close}
            />
        </ConfirmContext.Provider>
    );
};

export const useConfirm = () => {
    const confirm = useContext(ConfirmContext);
    if (!confirm) throw new Error('useConfirm must be used inside ConfirmProvider');
    return confirm;
};
