import React from 'react';
import { ListGroup } from 'react-bootstrap';
import './SearchResults.css';

export const doctorLabel = (doctor) => `${doctor.name} (${doctor.email})`;
export const patientName = (patient) => `${patient.firstName} ${patient.lastName}`;

const MESSAGES = {
    searching: 'Buscando...',
    done: 'Sin resultados',
    error: 'No se pudo buscar. Probá de nuevo.',
};

const SearchResults = ({ search: { status, results }, getLabel, onSelect }) => {
    if (status === 'idle') return null;
    if (results.length === 0) {
        return (
            <div className="search-results-dropdown search-results-message" role="status">
                {MESSAGES[status]}
            </div>
        );
    }
    return (
        <ListGroup className="search-results-dropdown">
            {results.map(result => (
                <ListGroup.Item key={result.id} action type="button" onClick={() => onSelect(result)}>
                    {getLabel(result)}
                </ListGroup.Item>
            ))}
        </ListGroup>
    );
};

export const SelectedName = ({ children }) => (
    <small className="text-success d-block mt-1">Seleccionado: {children}</small>
);

export default SearchResults;
