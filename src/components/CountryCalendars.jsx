import { memo, useMemo } from 'react';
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

const CountryCalendarsBody = memo(function CountryCalendarsBody({
  data,
  onToggleRu,
  onToggleBy,
}) {
  const months = useMemo(
    () => monthsBetween(data.params.start, data.result.deadline),
    [data.params.start, data.result.deadline],
  );

  const ruCounted = useMemo(() => new Set(data.result.ruCounted), [data.result]);
  const byCounted = useMemo(() => new Set(data.result.byCounted), [data.result]);

  const ruExclusions = useMemo(
    () => new Set(data.params.ruExclusions),
    [data.params.ruExclusions],
  );
  const byExclusions = useMemo(
    () => new Set(data.params.byExclusions),
    [data.params.byExclusions],
  );

  const countries = useMemo(
    () => [
      {
        id: 'ru',
        title: 'Россия',
        daysByYear: data.ruByYear,
        exclusions: ruExclusions,
        countedDates: ruCounted,
        onToggle: onToggleRu,
      },
      {
        id: 'by',
        title: 'Беларусь',
        daysByYear: data.byByYear,
        exclusions: byExclusions,
        countedDates: byCounted,
        onToggle: onToggleBy,
      },
    ],
    [
      data.ruByYear,
      data.byByYear,
      ruExclusions,
      byExclusions,
      ruCounted,
      byCounted,
      onToggleRu,
      onToggleBy,
    ],
  );

  const start = data.params.start;
  const deadline = data.result.deadline;

  return countries.map((country) => (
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
  ));
});

export default function CountryCalendars({ data, onToggleRu, onToggleBy, isRefreshing }) {
  return (
    <div className="calendars" aria-busy={isRefreshing}>
      <CountryCalendarsBody
        data={data}
        onToggleRu={onToggleRu}
        onToggleBy={onToggleBy}
      />
    </div>
  );
}