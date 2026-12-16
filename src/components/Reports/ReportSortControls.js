import React from 'react';
import { Form } from 'react-bootstrap';

const ReportSortControls = ({ sortBy, sortDirection, onSortByChange, onSortDirectionChange }) => (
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

export default ReportSortControls;
