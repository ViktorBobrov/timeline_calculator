const ITEMS = [
  ['day-working', 'рабочий'],
  ['day-off', 'выходной'],
  ['day-short', 'сокращённый'],
  ['day-excluded', 'исключение'],
  ['day-counted', 'засчитан'],
  ['day-start', 'старт'],
  ['day-deadline', 'сдача'],
];

export default function Legend() {
  return (
    <ul className="legend">
      {ITEMS.map(([type, label]) => (
        <li key={type}>
          <span className={`swatch ${type}`} /> {label}
        </li>
      ))}
    </ul>
  );
}
