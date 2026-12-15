import React from 'react';
import { Badge, Button } from 'react-bootstrap';
import { FaDownload, FaFile } from 'react-icons/fa';
import { formatShortDate } from '../../utils/dateUtils';
import { MobileCard, MobileCardActions, MobileCardList, MoreActionsMenu } from '../MobileCards/MobileCards';

const ReportCards = ({ reports, actions }) => (
    <MobileCardList emptyText="No se encontraron informes">
        {reports.map(report => (
            <MobileCard
                key={report.id}
                openLabel={`Ver detalles de ${report.title}`}
                onOpen={() => actions.onView(report.id)}
            >
                <p className="mobile-card-title mb-1">{report.title}</p>
                <div className="mobile-card-meta">
                    <span>{report.patient ? `${report.patient.firstName} ${report.patient.lastName}` : 'N/A'}</span>
                    <span aria-hidden="true">·</span>
                    <Badge bg="info" className="specialty-badge">
                        {report.specialty?.name || 'N/A'}
                    </Badge>
                </div>
                <div className="mobile-card-meta">
                    {report.doctor?.name || 'N/A'} · {formatShortDate(report.date)}
                </div>
                <MobileCardActions>
                    <Button variant="outline-secondary" onClick={() => actions.onPreview(report)}>
                        <FaFile />
                        Abrir
                    </Button>
                    <Button variant="outline-success" onClick={() => actions.onDownload(report)}>
                        <FaDownload />
                        Descargar
                    </Button>
                    <MoreActionsMenu
                        label={`Más acciones para ${report.title}`}
                        onEdit={actions.canModify(report) ? () => actions.onEdit(report) : null}
                        onDelete={actions.canModify(report) ? () => actions.onDelete(report) : null}
                    />
                </MobileCardActions>
            </MobileCard>
        ))}
    </MobileCardList>
);

export default ReportCards;
