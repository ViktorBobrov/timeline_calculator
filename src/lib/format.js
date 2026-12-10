import { parseISODate } from './calendar.js';

const ruDateLong = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatRuDateLong(iso) {
  return ruDateLong.format(parseISODate(iso));
}