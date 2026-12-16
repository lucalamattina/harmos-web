import React from 'react';
import { ListGroup } from 'react-bootstrap';
import './SearchResults.css';

export const doctorLabel = (doctor) => `${doctor.name} (${doctor.email})`;
export const patientName = (patient) => `${patient.firstName} ${patient.lastName}`;

const SearchResults = ({ results, getLabel, onSelect }) => {
    if (results.length === 0) return null;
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
