import React from 'react';
import { format, getDay, parse, startOfWeek } from 'date-fns';
import { es } from 'date-fns/locale';
import { Calendar, Views, dateFnsLocalizer } from 'react-big-calendar';
import { cardTitle } from './scheduleEvents';

const messages = {
    allDay: 'Todo el día',
    previous: 'Anterior',
    next: 'Siguiente',
    today: 'Hoy',
    month: 'Mes',
    week: 'Semana',
    work_week: 'Semana laboral',
    day: 'Día',
    agenda: 'Agenda',
    date: 'Fecha',
    time: 'Hora',
    event: 'Evento',
    noEventsInRange: 'No hay eventos en este rango.',
    showMore: total => `+ Ver más (${total})`
};

const localizer = dateFnsLocalizer({
    format,
    parse,
    startOfWeek,
    getDay,
    locales: { es },
});

const formats = {
    timeGutterFormat: 'HH:mm',
    dayHeaderFormat: 'eeee',
    weekdayFormat: 'eeee',
    dayFormat: 'eeee',
    dayRangeHeaderFormat: ({ start, end }, culture, dateLocalizer) =>
        dateLocalizer.format(start, 'eeee', culture) + ' - ' + dateLocalizer.format(end, 'eeee', culture)
};

const components = {
    work_week: {
        header: ({ date }) => <span>{format(date, 'eeee', { locale: es })}</span>
    }
};

const VIEWS = [Views.WORK_WEEK];
const SCROLL_TO_TIME = new Date(1970, 1, 1, 6);
const MIN_TIME = new Date(2016, 10, 1, 8, 0, 0);
const MAX_TIME = new Date(2016, 10, 1, 20, 0, 0);
const noop = () => {};

const ScheduleCalendar = ({ events, date, cardLabel, isMobile, selectable, onSelectEvent, onSelectSlot }) => {
    const height = isMobile ? 500 : 600;
    return (
        <div className="Scheduler" style={{ minHeight: `${height}px` }}>
            <Calendar
                key={`calendar-${isMobile ? 'mobile' : 'desktop'}-${events.length}`}
                views={VIEWS}
                defaultView={Views.WORK_WEEK}
                view={Views.WORK_WEEK}
                localizer={localizer}
                events={events}
                onSelectEvent={onSelectEvent}
                onSelectSlot={onSelectSlot}
                selectable={selectable}
                onView={noop}
                scrollToTime={SCROLL_TO_TIME}
                startAccessor="start"
                endAccessor="end"
                style={{
                    height,
                    margin: "0",
                    minHeight: `${height}px`,
                    backgroundColor: 'white'
                }}
                step={15}
                timeslots={4}
                min={MIN_TIME}
                max={MAX_TIME}
                toolbar={false}
                formats={formats}
                culture='es'
                messages={messages}
                components={components}
                titleAccessor={(event) => cardTitle(event, cardLabel)}
                allDaySlot={false}
                date={date}
                onNavigate={noop}
            />
        </div>
    );
};

export default ScheduleCalendar;
