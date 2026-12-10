import { calculate, parseISODate } from './calendar.js';
import { fetchYear } from './isdayoff.js';

export const YEAR_SPAN_LIMIT = 10;

const MAX_CALCULATE_ATTEMPTS = YEAR_SPAN_LIMIT + 1;

export async function loadDeadlineWithCalendars(options) {
  const {
    start,
    workingDays,
    mode,
    ruExclusions = [],
    byExclusions = [],
    fetchYearImpl = fetchYear,
    signal,
  } = options;

  const startYear = parseISODate(start).getUTCFullYear();
  const limitYear = startYear + YEAR_SPAN_LIMIT;
  const ruByYear = new Map();
  const byByYear = new Map();
  let usedFallback = false;

  async function ensureYear(year) {
    signal?.throwIfAborted();
    if (year > limitYear) {
      throw new Error(`Календарь дальше ${limitYear} года не загружаем.`);
    }
    const [ru, by] = await Promise.all([
      fetchYearImpl('ru', year, signal),
      fetchYearImpl('by', year, signal),
    ]);
    ruByYear.set(year, ru.days);
    byByYear.set(year, by.days);
    if (ru.fallback || by.fallback) {
      usedFallback = true;
    }
  }

  await ensureYear(startYear);

  let result;
  for (let attempt = 0; attempt < MAX_CALCULATE_ATTEMPTS; attempt += 1) {
    try {
      result = calculate({
        start,
        workingDays,
        mode,
        ruByYear,
        byByYear,
        ruExclusions: new Set(ruExclusions),
        byExclusions: new Set(byExclusions),
      });
      break;
    } catch (error) {
      if (error.code === 'MISSING_YEAR') {
        await ensureYear(error.missingYear);
        continue;
      }
      throw error;
    }
  }

  if (!result) {
    throw new Error(`Календарь дальше ${limitYear} года не загружаем.`);
  }

  return { result, usedFallback, ruByYear, byByYear };
}