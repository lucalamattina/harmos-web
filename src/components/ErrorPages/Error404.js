import React from 'react';
import { FaSearch } from 'react-icons/fa';
import StatusPage from './StatusPage';

const Error404 = ({ title = 'Página no encontrada', message = 'La página que buscás no existe o se movió. Revisá la dirección o volvé al inicio.' }) => (
    <StatusPage icon={FaSearch} title={title} message={message} />
);

export default Error404;
