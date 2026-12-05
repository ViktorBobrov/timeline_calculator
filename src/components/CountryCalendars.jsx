import { parseISODate } from '../lib/calendar.js';
import MonthGrid from './MonthGrid.jsx';

function monthsBetween(startIso, endIso) {
  const start = parseISODate(startIso);
  const end = parseISODate(endIso);
  const months = [];
  let cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  const last = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1);
  while (cursor.getTime() <= last) {
    months.push({ year: cursor.getUTCFullYear(), month: cursor.getUTCMonth() });
    cursor = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1));
  }
  return months;
}

export default function CountryCalendars({
  start,
  deadline,
  ruCountedDates,
  byCountedDates,
  ruDays,
  byDays,
  ruExclusions,
  byExclusions,
  onToggleRu,
  onToggleBy,
}) {
  const months = monthsBetween(start, deadline);
  const countries = [
    {
      id: 'ru',
      title: 'Россия',
      daysByYear: ruDays,
      exclusions: ruExclusions,
      countedDates: ruCountedDates,
      onToggle: onToggleRu,
    },
    {
      id: 'by',
      title: 'Беларусь',
      daysByYear: byDays,
      exclusions: byExclusions,
      countedDates: byCountedDates,
      onToggle: onToggleBy,
    },
  ];

  return (
    <div className="calendars">
      {countries.map((country) => (
        <section key={country.id} className="country">
          <h2>{country.title}</h2>
          {months.map((item) => (
            <MonthGrid
              key={`${country.id}-${item.year}-${item.month}`}
              year={item.year}
              month={item.month}
              countryLabel={country.title}
              daysByYear={country.daysByYear}
              exclusions={country.exclusions}
              start={start}
              deadline={deadline}
              countedDates={country.countedDates}
              onToggle={country.onToggle}
            />
          ))}
        </section>
      ))}
    </div>
  );
}
