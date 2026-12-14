import React from 'react';
import { Button, Card, Col, Collapse, Row } from 'react-bootstrap';
import { FaChevronDown, FaChevronUp, FaFilter } from 'react-icons/fa';
import './FilterCard.css';

export const FilterField = ({ children, ...cols }) => (
    <Col xs={12} md={6} lg={3} {...cols}>
        {children}
    </Col>
);

const FilterCard = ({ expanded, onToggle, activeCount = 0, onClear, action, summary, notice, children }) => (
    <Card className="filter-card mb-4">
        <Card.Body>
            <div className="filter-card-header">
                <Button
                    variant="link"
                    className="filter-card-toggle"
                    aria-expanded={expanded}
                    onClick={onToggle}
                >
                    <FaFilter className="me-2" />
                    Filtros
                    {!expanded && activeCount > 0 ? ` (${activeCount})` : ''}
                    {expanded ? <FaChevronUp className="ms-2" /> : <FaChevronDown className="ms-2" />}
                </Button>
                <div className="filter-card-actions">
                    <Button
                        variant="outline-secondary"
                        size="sm"
                        className="filter-card-clear"
                        onClick={onClear}
                    >
                        Limpiar filtros
                    </Button>
                    {action}
                </div>
            </div>
            {notice}
            {summary && !expanded && <div className="filter-card-summary">{summary}</div>}
            <Collapse in={expanded}>
                <div>
                    <Row className="filter-card-fields g-3">{children}</Row>
                </div>
            </Collapse>
        </Card.Body>
    </Card>
);

export default FilterCard;
