import React from 'react';
import { Form, InputGroup } from 'react-bootstrap';
import { FilterField } from '../FilterCard/FilterCard';
import { MineChipField, MineLink } from '../MineFilter/MineFilter';
import SearchResults, { SelectedName, doctorLabel, patientName } from './SearchResults';

const ScheduleFilters = ({ filters, canFilterMine, mineChipProps }) => {
    const { doctorSearch, patientSearch, selectedDoctor, selectedPatient, showMineChip } = filters;

    const selectPatient = (patient) => {
        filters.setSelectedPatient(patient);
        patientSearch.setTerm(patientName(patient));
        patientSearch.clearResults();
    };

    const selectDoctor = (doctor) => {
        filters.setSelectedDoctor(doctor);
        doctorSearch.setTerm(doctor.name);
        doctorSearch.clearResults();
    };

    return (
        <>
            <FilterField lg={6}>
                <Form.Group style={{ position: 'relative' }}>
                    <Form.Label>Paciente</Form.Label>
                    <InputGroup>
                        <InputGroup.Text>
                            <i className="bi bi-search"></i>
                        </InputGroup.Text>
                        <Form.Control
                            type="text"
                            placeholder="Buscar por nombre de paciente..."
                            value={patientSearch.term}
                            onChange={e => {
                                patientSearch.setTerm(e.target.value);
                                filters.setSelectedPatient(null);
                            }}
                        />
                    </InputGroup>
                    <SearchResults results={patientSearch.results} getLabel={patientName} onSelect={selectPatient} />
                    {selectedPatient && <SelectedName>{patientName(selectedPatient)}</SelectedName>}
                </Form.Group>
            </FilterField>
            <FilterField lg={6}>
                <Form.Group style={{ position: 'relative' }}>
                    <div className="d-flex justify-content-between align-items-baseline">
                        <Form.Label>Terapeuta</Form.Label>
                        {!showMineChip && canFilterMine && (
                            <MineLink onClick={() => filters.changeOnlyMine(true)} />
                        )}
                    </div>
                    <InputGroup>
                        <InputGroup.Text>
                            <i className="bi bi-person"></i>
                        </InputGroup.Text>
                        {showMineChip ? (
                            <MineChipField {...mineChipProps} />
                        ) : (
                            <Form.Control
                                type="text"
                                placeholder="Buscar por nombre de terapeuta..."
                                value={doctorSearch.term}
                                onChange={e => {
                                    doctorSearch.setTerm(e.target.value);
                                    filters.setSelectedDoctor(null);
                                }}
                            />
                        )}
                    </InputGroup>
                    <SearchResults results={doctorSearch.results} getLabel={doctorLabel} onSelect={selectDoctor} />
                    {selectedDoctor && <SelectedName>{selectedDoctor.name}</SelectedName>}
                </Form.Group>
            </FilterField>
        </>
    );
};

export default ScheduleFilters;
