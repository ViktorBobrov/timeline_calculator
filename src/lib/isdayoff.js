import { makeWeekendYearData, parseYearData } from './calendar.js';

const API_URL = 'https://isdayoff.ru/api/getdata';

const yearCache = new Map();

export function buildYearUrl(cc, year) {
  const params = new URLSearchParams({
    year: String(year),
    cc,
    pre: '1',
  });
  return `${API_URL}?${params.toString()}`;
}

function fallbackYear(year) {
  return { days: makeWeekendYearData(year), fallback: true };
}

export async function fetchYear(cc, year, signal) {
  const key = `${cc}:${year}`;
  const cached = yearCache.get(key);
  if (cached) {
    return { days: cached, fallback: false };
  }

  try {
    const response = await fetch(buildYearUrl(cc, year), { signal });
    if (!response.ok) {
      return fallbackYear(year);
    }
    const days = parseYearData(await response.text(), year);
    yearCache.set(key, days);
    return { days, fallback: false };
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }
    return fallbackYear(year);
  }
}