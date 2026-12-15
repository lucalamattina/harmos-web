import React from 'react';
import { Form } from 'react-bootstrap';

const ReportSortControls = ({ compact, sortBy, sortDirection, onSortByChange, onSortDirectionChange }) => {
    if (compact) {
        return (
            <Form.Select
                size="sm"
                className="w-auto"
                aria-label="Ordenar informes"
                value={`${sortBy}-${sortDirection}`}
                onChange={(e) => {
                    const [by, direction] = e.target.value.split('-');
                    onSortByChange(by);
                    onSortDirectionChange(direction);
                }}
            >
                <option value="date-desc">Más recientes primero</option>
                <option value="date-asc">Más antiguos primero</option>
                <option value="title-asc">Título A-Z</option>
                <option value="title-desc">Título Z-A</option>
            </Form.Select>
        );
    }

    return (
        <div className="d-flex align-items-center gap-2 flex-wrap">
            <Form.Group className="d-flex align-items-center gap-2 mb-0">
                <Form.Label className="mb-0 small text-muted">Ordenar por</Form.Label>
                <Form.Select
                    size="sm"
                    value={sortBy}
                    onChange={(e) => onSortByChange(e.target.value)}
                    style={{ width: 'auto' }}
                >
                    <option value="date">Fecha</option>
                    <option value="title">Título</option>
                    <option value="id">Id</option>
                </Form.Select>
            </Form.Group>
            <Form.Group className="d-flex align-items-center gap-2 mb-0">
                <Form.Label className="mb-0 small text-muted">Dirección</Form.Label>
                <Form.Select
                    size="sm"
                    value={sortDirection}
                    onChange={(e) => onSortDirectionChange(e.target.value)}
                    style={{ width: 'auto' }}
                >
                    <option value="desc">Descendente</option>
                    <option value="asc">Ascendente</option>
                </Form.Select>
            </Form.Group>
        </div>
    );
};

export default ReportSortControls;
