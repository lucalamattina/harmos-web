import React from 'react';
import PropTypes from 'prop-types';
import { Button } from 'react-bootstrap';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { pageItems } from './pageItems';
import './Pagination.css';

// Paginado común a todas las pantallas. `page` va en base 0, como lo devuelve la API.
const Pagination = ({ page, totalPages, onChange, className = '' }) => {
    if (!totalPages || totalPages <= 1) return null;

    const go = (target) => {
        if (target >= 0 && target < totalPages && target !== page) onChange(target);
    };

    return (
        <nav className={`harmos-pagination ${className}`} aria-label="Paginado">
            <Button
                variant="outline-secondary"
                className="harmos-pagination-arrow"
                onClick={() => go(page - 1)}
                disabled={page <= 0}
                aria-label="Página anterior"
            >
                <FaChevronLeft aria-hidden="true" />
            </Button>
            {pageItems(page, totalPages).map((item, i) =>
                item === 'gap' ? (
                    <span key={`gap-${i}`} className="harmos-pagination-gap" aria-hidden="true">…</span>
                ) : (
                    <Button
                        key={item}
                        variant={item === page ? 'primary' : 'outline-primary'}
                        onClick={() => go(item)}
                        aria-label={`Página ${item + 1}`}
                        aria-current={item === page ? 'page' : undefined}
                    >
                        {item + 1}
                    </Button>
                )
            )}
            <Button
                variant="outline-secondary"
                className="harmos-pagination-arrow"
                onClick={() => go(page + 1)}
                disabled={page >= totalPages - 1}
                aria-label="Página siguiente"
            >
                <FaChevronRight aria-hidden="true" />
            </Button>
        </nav>
    );
};

Pagination.propTypes = {
    page: PropTypes.number.isRequired,
    totalPages: PropTypes.number.isRequired,
    onChange: PropTypes.func.isRequired,
    className: PropTypes.string,
};

export default Pagination;
