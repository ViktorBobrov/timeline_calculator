import { dayOfYear, parseISODate } from '../lib/calendar.js';

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

const monthTitle = new Intl.DateTimeFormat('ru-RU', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

function isoOf(year, month, day) {
  const date = new Date(Date.UTC(year, month, day));
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function typeOf(daysByYear, iso) {
  const date = parseISODate(iso);
  const days = daysByYear.get(date.getUTCFullYear());
  if (!days) {
    return null;
  }
  return days[dayOfYear(date) - 1];
}

function typeLabel(type, excluded) {
  if (excluded) {
    return 'исключение';
  }
  if (type === 1) {
    return 'выходной';
  }
  if (type === 2) {
    return 'сокращённый';
  }
  return 'рабочий';
}

export default function MonthGrid({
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
  const cells = [];

  for (let index = 0; index < leadingBlanks; index += 1) {
    cells.push(<span key={`blank-${index}`} className="day day-blank" />);
  }

  for (let day = 1; day <= dayCount; day += 1) {
    const iso = isoOf(year, month, day);
    const type = typeOf(daysByYear, iso);
    const excluded = exclusions.includes(iso);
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
    if (type === 1) {
      classes.push('day-off');
    } else if (type === 2) {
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
        {type === 1 && !excluded && <span className="day-tag">вых</span>}
        {type === 2 && !excluded && <span className="day-tag">сокр</span>}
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
}
