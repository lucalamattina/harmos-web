import { useEffect, useState } from 'react';
import { getPatients, getUsers } from '../../api/api';
import { PATIENT_SORT } from '../../api/patients';
import { getTokenUserId } from '../../utils/auth';

const MAX_RESULTS = 20;
const MIN_LETTERS = 2;
const SEARCH_DELAY_MS = 500;
const IDLE = { status: 'idle', results: [] };

export const searchDoctors = async (params) => {
    const users = await getUsers({ size: MAX_RESULTS, ...params });
    return users.filter(u => u.roles && (u.roles.includes('DOCTOR') || u.roles.includes('ADMINISTRATOR')));
};

export const searchPatients = (params) =>
    getPatients(new URLSearchParams([...Object.entries(params), ['size', MAX_RESULTS], ...PATIENT_SORT]));

export const searchOwnPatients = async (params) => {
    const doctorId = getTokenUserId();
    return doctorId ? searchPatients({ ...params, doctorId }) : [];
};

export const useNameSearch = (searchFn) => {
    const [term, setTerm] = useState('');
    const [query, setQuery] = useState('');
    const [search, setSearch] = useState(IDLE);

    useEffect(() => {
        if (query.length < MIN_LETTERS) {
            setSearch(IDLE);
            return undefined;
        }

        let isCurrent = true;
        setSearch({ status: 'searching', results: [] });
        const timer = setTimeout(async () => {
            try {
                const results = await searchFn({ name: query });
                if (isCurrent) setSearch({ status: 'done', results });
            } catch (err) {
                if (isCurrent) setSearch({ status: 'error', results: [] });
            }
        }, SEARCH_DELAY_MS);

        return () => {
            isCurrent = false;
            clearTimeout(timer);
        };
    }, [query, searchFn]);

    const type = (value) => {
        setTerm(value);
        setQuery(value.trim());
    };

    const choose = (name) => {
        setTerm(name);
        setQuery('');
    };

    return { term, type, choose, ...search };
};
