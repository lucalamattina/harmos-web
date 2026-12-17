import React from 'react';
import SpecialtyBadge from '../SpecialtyBadge/SpecialtyBadge';

const isAdministrator = (user) => Boolean(user.roles?.includes('ADMINISTRATOR'));

export const canAssignSpecialty = (user) => !isAdministrator(user);

export const UserSpecialty = ({ user }) => {
    if (user.specialty) return <SpecialtyBadge name={user.specialty} />;
    if (isAdministrator(user)) return 'Administración';
    return <span className="badge text-bg-warning">Sin especialidad</span>;
};

export const UserEmail = ({ email }) => {
    const [name, domain] = (email || '').split('@');
    if (!domain) return email;
    return <>{name}@<wbr />{domain}</>;
};
