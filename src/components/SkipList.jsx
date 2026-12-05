import { parseISODate } from '../lib/calendar.js';

const dateFormat = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export default function SkipList({ skipped }) {
  return (
    <section className="skips">
      <h2>Пропущенные дни</h2>
      {skipped.length === 0 ? (
        <p>Пропущенных дней нет.</p>
      ) : (
        <ul>
          {skipped.map((day) => (
            <li key={day.date}>
              {dateFormat.format(parseISODate(day.date))} — {day.reasons.join(', ')}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
