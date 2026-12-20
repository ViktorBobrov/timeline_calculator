import { formatRuDateLong } from '../lib/format.js';
import { getModeLabel } from './modes.js';

export default function DeadlineStatus({
  status,
  errorText,
  fallback,
  result,
  isRefreshing = false,
}) {
  let announcement = '';
  if (result && (status === 'ready' || status === 'loading')) {
    announcement = `Сдача: ${formatRuDateLong(result.deadline)}. Засчитано ${result.counted.length}, пропущено ${result.skipped.length}.`;
    if (fallback) {
      announcement += ' isDayOff недоступен, считаем только субботу и воскресенье.';
    }
  } else if (status === 'loading' && !result) {
    announcement = 'Загружаем календарь…';
  }

  return (
    <>
      <p className="visually-hidden" role="status">
        {announcement}
      </p>
      {status === 'idle' && <p className="status">Укажите дату старта.</p>}
      {status === 'invalid' && (
        <p className="status">Исправьте число рабочих дней.</p>
      )}
      {status === 'loading' && !result && (
        <p className="status">Загружаем календарь…</p>
      )}
      {status === 'error' && (
        <p className="error" role="alert">
          {errorText}
        </p>
      )}
      {fallback && result && (
        <p className="banner">
          isDayOff недоступен, считаем только субботу и воскресенье
        </p>
      )}
      {result && (
        <section className="result" aria-busy={isRefreshing}>
          <p>Сдача: {formatRuDateLong(result.deadline)}</p>
          <p>Режим: {getModeLabel(result.mode)}</p>
          <p>Засчитано рабочих дней: {result.counted.length}</p>
          <p>Пропущено дней: {result.skipped.length}</p>
        </section>
      )}
    </>
  );
}