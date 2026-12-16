import React from 'react';
import { Form, InputGroup } from 'react-bootstrap';
import { FilterChip } from './FilterChip';
import SearchResults from './SearchResults';

const NameFilter = ({ label, icon, placeholder, search, getLabel, onSelect, chip, onShowMine }) => {
    const select = (person) => {
        search.choose('');
        onSelect(person);
    };

    return (
        <Form.Group className="position-relative">
            <div className="d-flex justify-content-between align-items-baseline">
                <Form.Label>{label}</Form.Label>
                {onShowMine && (
                    <button type="button" className="mine-link" onClick={onShowMine}>
                        Solo los míos
                    </button>
                )}
            </div>
            <InputGroup>
                <InputGroup.Text>
                    <i className={`bi ${icon}`}></i>
                </InputGroup.Text>
                {chip ? (
                    <div className="form-control filter-chip-box">
                        <FilterChip {...chip} />
                    </div>
                ) : (
                    <Form.Control
                        type="text"
                        placeholder={placeholder}
                        aria-label={label}
                        value={search.term}
                        onChange={(e) => search.type(e.target.value)}
                    />
                )}
            </InputGroup>
            {!chip && <SearchResults results={search.results} getLabel={getLabel} onSelect={select} />}
        </Form.Group>
    );
};

export default NameFilter;
