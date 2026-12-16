import { useEffect, useState } from 'react';
import { getPatients, getUsers } from '../../api/api';
import { getTokenUserId } from '../../utils/auth';

const MAX_RESULTS = 20;

export const searchDoctors = async (params) => {
    const users = await getUsers({ size: MAX_RESULTS, ...params });
    return users.filter(u => u.roles && (u.roles.includes('DOCTOR') || u.roles.includes('ADMINISTRATOR')));
};

export const searchPatients = (params) => getPatients({ size: MAX_RESULTS, ...params });

export const searchOwnPatients = async (params) => {
    const doctorId = getTokenUserId();
    return doctorId ? searchPatients({ ...params, doctorId }) : [];
};

const SEARCH_DELAY_MS = 500;

/** Suggestions for a name typed by the user. `searchFn` must be stable between renders. */
export const useNameSearch = (searchFn) => {
    const [term, setTerm] = useState('');
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);

    useEffect(() => {
        if (query.length < 2) {
            setResults([]);
            setIsSearching(false);
            return undefined;
        }

        let isCurrent = true;
        const timer = setTimeout(async () => {
            setIsSearching(true);
            const found = await searchFn({ name: query }).catch(() => []);
            if (!isCurrent) return;
            setResults(found);
            setIsSearching(false);
        }, SEARCH_DELAY_MS);

        return () => {
            isCurrent = false;
            clearTimeout(timer);
        };
    }, [query, searchFn]);

    const type = (value) => {
        setTerm(value);
        setQuery(value);
    };

    /** Shows the chosen name, or nothing, without searching for it. */
    const choose = (name) => {
        setTerm(name);
        setQuery('');
    };

    return { term, type, choose, results, isSearching };
};
