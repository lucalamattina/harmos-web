import { useEffect, useState } from 'react';
import { getPatients, getUsers } from '../../api/api';
import { useDebounce } from '../../hooks/useDebounce';

export const searchDoctors = async (params) => {
    const users = await getUsers(params);
    return users.filter(u => u.roles && (u.roles.includes('DOCTOR') || u.roles.includes('ADMINISTRATOR')));
};

export const searchPatients = (params) => getPatients(params);

/** Suggestions for a name typed by the user. `searchFn` must be stable between renders. */
export const useNameSearch = (searchFn) => {
    const [term, setTerm] = useState('');
    const [results, setResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const debouncedTerm = useDebounce(term, 500);

    useEffect(() => {
        const search = async () => {
            if (debouncedTerm.length < 2) {
                setResults([]);
                return;
            }
            setIsSearching(true);
            try {
                setResults(await searchFn({ name: debouncedTerm }));
            } catch (error) {
                setResults([]);
            }
            setIsSearching(false);
        };

        search();
    }, [debouncedTerm, searchFn]);

    const clearResults = () => setResults([]);

    return { term, setTerm, results, clearResults, isSearching };
};
