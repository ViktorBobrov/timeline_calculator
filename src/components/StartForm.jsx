import { useId } from 'react';
import { MODE_OPTIONS } from './modes.js';

export default function StartForm({
  start,
  days,
  mode,
  daysError,
  onStartChange,
  onDaysChange,
  onDaysCommit,
  onModeChange,
}) {
  const daysErrorId = useId();
  return (
    <form
      className="form"
      onSubmit={(event) => {
        event.preventDefault();
      }}
    >
      <label className="field">
        Дата старта
        <input
          type="date"
          name="start"
          value={start}
          onChange={(event) => {
            onStartChange(event.target.value);
          }}
        />
      </label>
      <label className="field">
        Рабочих дней
        <input
          type="number"
          name="days"
          min="1"
          max="3660"
          step="1"
          inputMode="numeric"
          value={days}
          aria-invalid={daysError ? true : undefined}
          aria-describedby={daysError ? daysErrorId : undefined}
          onChange={(event) => {
            onDaysChange(event.target.value);
          }}
          onBlur={onDaysCommit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              onDaysCommit();
            }
          }}
        />
      </label>
      {daysError && (
        <p id={daysErrorId} className="error">
          {daysError}
        </p>
      )}
      <fieldset className="modes">
        <legend>Календарь</legend>
        {MODE_OPTIONS.map((option) => (
          <label key={option.id}>
            <input
              type="radio"
              name="mode"
              value={option.id}
              checked={mode === option.id}
              onChange={() => {
                onModeChange(option.id);
              }}
            />
            {option.label}
          </label>
        ))}
      </fieldset>
    </form>
  );
}