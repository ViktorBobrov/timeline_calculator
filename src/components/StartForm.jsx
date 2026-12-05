import { MODE_OPTIONS } from './modes.js';

export default function StartForm({ start, days, mode, onChange }) {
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
            onChange({ start: event.target.value });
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
          onChange={(event) => {
            onChange({ days: event.target.value });
          }}
        />
      </label>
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
                onChange({ mode: option.id });
              }}
            />
            {option.label}
          </label>
        ))}
      </fieldset>
    </form>
  );
}
