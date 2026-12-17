import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Form, InputGroup } from 'react-bootstrap';
import { FilterChip } from './FilterChip';
import SearchResults from './SearchResults';

const NameFilter = ({ label, icon, placeholder, search, getLabel, onSelect, chip, onShowMine }) => {
    const [isOpen, setIsOpen] = useState(false);
    const groupRef = useRef(null);
    const controlRef = useRef(null);
    const movesFocus = useRef(false);

    // A passive effect of the previous render could still run first and focus the control being replaced.
    useLayoutEffect(() => {
        if (movesFocus.current) controlRef.current?.focus();
        movesFocus.current = false;
    });

    useEffect(() => {
        if (!isOpen) return undefined;
        const closeFromOutside = (event) => {
            if (!groupRef.current?.contains(event.target)) setIsOpen(false);
        };
        document.addEventListener('mousedown', closeFromOutside);
        document.addEventListener('focusin', closeFromOutside);
        return () => {
            document.removeEventListener('mousedown', closeFromOutside);
            document.removeEventListener('focusin', closeFromOutside);
        };
    }, [isOpen]);

    const swapControl = (change) => {
        movesFocus.current = true;
        setIsOpen(false);
        change();
    };

    const select = (person) => swapControl(() => {
        search.choose('');
        onSelect(person);
    });

    return (
        <Form.Group
            ref={groupRef}
            className="position-relative"
            onKeyDown={(e) => { if (e.key === 'Escape') setIsOpen(false); }}
        >
            <div className="d-flex justify-content-between align-items-baseline">
                <Form.Label>{label}</Form.Label>
                {onShowMine && (
                    <button type="button" className="mine-link" onClick={() => swapControl(onShowMine)}>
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
                        <FilterChip {...chip} onRemove={() => swapControl(chip.onRemove)} removeRef={controlRef} />
                    </div>
                ) : (
                    <Form.Control
                        ref={controlRef}
                        type="text"
                        placeholder={placeholder}
                        aria-label={label}
                        value={search.term}
                        onFocus={() => setIsOpen(true)}
                        onChange={(e) => {
                            setIsOpen(true);
                            search.type(e.target.value);
                        }}
                    />
                )}
            </InputGroup>
            {!chip && isOpen && <SearchResults search={search} getLabel={getLabel} onSelect={select} />}
        </Form.Group>
    );
};

export default NameFilter;
