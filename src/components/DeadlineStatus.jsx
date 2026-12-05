import { parseISODate } from '../lib/calendar.js';
import { MODE_OPTIONS } from './modes.js';

const MODE_LABELS = Object.fromEntries(MODE_OPTIONS.map((option) => [option.id, option.label]));

const deadlineFormat = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

function formatDeadline(iso) {
  return deadlineFormat.format(parseISODate(iso));
}

export default function DeadlineStatus({ status, errorText, fallback, result }) {
  return (
    <>
      {status === 'idle' && <p className="status">Укажите дату старта.</p>}
      {status === 'loading' && <p className="status">Загружаем календарь…</p>}
      {status === 'error' && (
        <p className="error" role="alert">
          {errorText}
        </p>
      )}
      {fallback && status === 'ready' && (
        <p className="banner" role="status">
          isDayOff недоступен, считаем только субботу и воскресенье
        </p>
      )}
      {status === 'ready' && result && (
        <section className="result" aria-live="polite">
          <p>Сдача: {formatDeadline(result.deadline)}</p>
          <p>Режим: {MODE_LABELS[result.mode]}</p>
          <p>Засчитано рабочих дней: {result.counted.length}</p>
          <p>Пропущено дней: {result.skipped.length}</p>
        </section>
      )}
    </>
  );
}
