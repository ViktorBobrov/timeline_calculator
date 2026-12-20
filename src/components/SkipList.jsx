import { memo } from 'react';
import { formatRuDateLong } from '../lib/format.js';

const SkipList = memo(function SkipList({ skipped }) {
  return (
    <section className="skips">
      <h2>Пропущенные дни</h2>
      {skipped.length === 0 ? (
        <p>Пропущенных дней нет.</p>
      ) : (
        <ul>
          {skipped.map((day) => (
            <li key={day.date}>
              {formatRuDateLong(day.date)} — {day.reasons.join(', ')}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
});

export default SkipList;