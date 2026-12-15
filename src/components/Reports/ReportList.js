import React from 'react';
import { Card, Spinner } from 'react-bootstrap';
import Pagination from '../Pagination/Pagination';
import ReportCards from './ReportCards';
import ReportSortControls from './ReportSortControls';
import ReportTable from './ReportTable';

const loadingOverlayStyle = {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10
};

const ReportList = ({ reports, showCards, loading, sort, pagination, actions }) => (
    <Card className="reports-table-container">
        <Card.Header className={`d-flex justify-content-between align-items-center gap-2 ${showCards ? '' : 'flex-wrap'}`}>
            <span>Informes</span>
            <ReportSortControls compact={showCards} {...sort} />
        </Card.Header>
        <Card.Body style={{position: 'relative', minHeight: '200px'}}>
            {loading && (
                <div style={loadingOverlayStyle}>
                    <Spinner animation="border" variant="primary" />
                </div>
            )}
            {showCards
                ? <ReportCards reports={reports} actions={actions} />
                : <ReportTable reports={reports} actions={actions} />}
        </Card.Body>

        {pagination.totalPages > 1 && (
            <Card.Footer>
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <div className="d-flex align-items-center">
                        <span className="text-muted me-3">
                            Mostrando {reports.length} de {pagination.totalElements} informes
                        </span>
                    </div>

                    <Pagination page={pagination.page} totalPages={pagination.totalPages} onChange={pagination.onChange} className="my-0" />
                </div>
            </Card.Footer>
        )}
    </Card>
);

export default ReportList;
