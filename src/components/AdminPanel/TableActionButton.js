import React from 'react';
import { Button, OverlayTrigger, Tooltip } from 'react-bootstrap';

const TableActionButton = ({ tooltip, variant, className, onClick, children }) => (
    <OverlayTrigger placement="top" overlay={<Tooltip>{tooltip}</Tooltip>}>
        <Button variant={variant} size="sm" className={className} onClick={onClick} aria-label={tooltip}>
            {children}
        </Button>
    </OverlayTrigger>
);

export default TableActionButton;
