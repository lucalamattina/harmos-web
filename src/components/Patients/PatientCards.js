import React from 'react';
import { Button } from 'react-bootstrap';
import { FaEye } from 'react-icons/fa';
import { MobileCard, MobileCardActions, MobileCardList, MoreActionsMenu } from '../MobileCards/MobileCards';
import { statusLabel, statusVariant } from './patientStatus';

const telHref = (phone) => `tel:${String(phone || '').replace(/[^\d+]/g, '')}`;

const PatientCards = ({ patients, isAdmin, actions }) => (
    <MobileCardList emptyText="No se encontraron pacientes con ese nombre">
        {patients.map(patient => {
            const name = `${patient.firstName} ${patient.lastName}`;
            return (
                <MobileCard
                    key={patient.id}
                    openLabel={`Ver paciente ${name}`}
                    onOpen={() => actions.onView(patient.id)}
                >
                    <div className="mobile-card-header">
                        <p className="mobile-card-title">{name}</p>
                        <span className={`badge rounded-pill mobile-card-status text-bg-${statusVariant(patient.status)}`}>
                            {statusLabel(patient.status)}
                        </span>
                    </div>
                    {patient.phone && (
                        <a
                            className="mobile-card-tel"
                            href={telHref(patient.phone)}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <i className="bi bi-telephone me-2"></i>
                            {patient.phone}
                        </a>
                    )}
                    <MobileCardActions>
                        <Button variant="outline-primary" onClick={() => actions.onView(patient.id)}>
                            <FaEye />
                            Ver paciente
                        </Button>
                        {isAdmin && (
                            <MoreActionsMenu
                                label={`Más acciones para ${name}`}
                                onEdit={() => actions.onEdit(patient)}
                                onDelete={() => actions.onDelete(patient)}
                            />
                        )}
                    </MobileCardActions>
                </MobileCard>
            );
        })}
    </MobileCardList>
);

export default PatientCards;
