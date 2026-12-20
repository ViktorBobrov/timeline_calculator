import { memo } from 'react';
import {
  DAY_OFF,
  DAY_SHORTENED,
  dayOfYearFromParts,
  isoFromUtcParts,
} from '../lib/calendar.js';

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

const monthTitle = new Intl.DateTimeFormat('ru-RU', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

function typeLabel(type, excluded) {
  if (excluded) {
    return 'исключение';
  }
  if (type === DAY_OFF) {
    return 'выходной';
  }
  if (type === DAY_SHORTENED) {
    return 'сокращённый';
  }
  return 'рабочий';
}

const MonthGrid = memo(function MonthGrid({
  year,
  month,
  countryLabel,
  daysByYear,
  exclusions,
  start,
  deadline,
  countedDates,
  onToggle,
}) {
  const leadingBlanks = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const dayCount = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const firstDayOfYear = dayOfYearFromParts(year, month, 1);
  const yearDays = daysByYear.get(year) ?? null;
  const cells = [];

  for (let index = 0; index < leadingBlanks; index += 1) {
    cells.push(<span key={`blank-${index}`} className="day day-blank" />);
  }

  for (let day = 1; day <= dayCount; day += 1) {
    const iso = isoFromUtcParts(year, month, day);
    const type = yearDays ? yearDays[firstDayOfYear + day - 2] : null;
    const excluded = exclusions.has(iso);
    const marks = [];
    if (iso === start) {
      marks.push('старт');
    }
    if (countedDates.has(iso)) {
      marks.push('засчитан');
    }
    if (iso === deadline) {
      marks.push('сдача');
    }
    const classes = ['day'];
    if (type === DAY_OFF) {
      classes.push('day-off');
    } else if (type === DAY_SHORTENED) {
      classes.push('day-short');
    } else {
      classes.push('day-working');
    }
    if (excluded) {
      classes.push('day-excluded');
    }
    if (iso === start) {
      classes.push('day-start');
    }
    if (countedDates.has(iso)) {
      classes.push('day-counted');
    }
    if (iso === deadline) {
      classes.push('day-deadline');
    }

    cells.push(
      <button
        key={iso}
        type="button"
        className={classes.join(' ')}
        aria-pressed={excluded}
        aria-label={`${countryLabel}, ${iso}, ${typeLabel(type, excluded)}${marks.length > 0 ? `, ${marks.join(', ')}` : ''}`}
        onClick={() => {
          onToggle(iso);
        }}
      >
        <span className="day-number">{day}</span>
        {excluded && <span className="day-tag">искл</span>}
        {type === DAY_OFF && !excluded && <span className="day-tag">вых</span>}
        {type === DAY_SHORTENED && !excluded && <span className="day-tag">сокр</span>}
        {marks.length > 0 && <span className="day-tag">{marks.join(' ')}</span>}
      </button>,
    );
  }

  return (
    <section className="month">
      <h3>{monthTitle.format(new Date(Date.UTC(year, month, 1)))}</h3>
      <div className="month-grid">
        {WEEKDAYS.map((name) => (
          <span key={name} className="weekday">
            {name}
          </span>
        ))}
        {cells}
      </div>
    </section>
  );
});

export default MonthGrid;