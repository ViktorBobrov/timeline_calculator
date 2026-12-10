import { formatRuDateLong } from '../lib/format.js';
import { getModeLabel } from './modes.js';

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
          <p>Сдача: {formatRuDateLong(result.deadline)}</p>
          <p>Режим: {getModeLabel(result.mode)}</p>
          <p>Засчитано рабочих дней: {result.counted.length}</p>
          <p>Пропущено дней: {result.skipped.length}</p>
        </section>
      )}
    </>
  );
}