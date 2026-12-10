// Чистая логика калькулятора рабочих сроков.
// Без DOM и без fetch: проверяется через `node --test`.
// Контракт isDayOff: строка длиной 365 (366 в високосный год),
// индекс = dayOfYear - 1, символы: 0 рабочий, 1 выходной, 2 сокращённый.

export const DAY_WORKING = 0;
export const DAY_OFF = 1;
export const DAY_SHORTENED = 2;

export const MAX_WORKING_DAYS = 3660;

const MAX_SCAN_STEPS = 36600;

export const CALENDAR_LABELS = { ru: 'RU', by: 'BY' };

export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInYear(year) {
  return isLeapYear(year) ? 366 : 365;
}

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseISODate(iso) {
  const match = ISO_RE.exec(String(iso));
  if (!match) {
    throw new Error(`Некорректная дата: ${iso}. Ожидается формат YYYY-MM-DD.`);
  }
  const [, y, m, d] = match;
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  if (
    date.getUTCFullYear() !== Number(y) ||
    date.getUTCMonth() !== Number(m) - 1 ||
    date.getUTCDate() !== Number(d)
  ) {
    throw new Error(`Недействительная дата: ${iso}.`);
  }
  return date;
}

export function toISODate(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date, days) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export function dayOfYear(date) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  return Math.floor((date.getTime() - start) / 86400000) + 1;
}

export function parseWorkingDays(value) {
  const text = String(value ?? '').trim();
  if (!/^\d+$/.test(text)) {
    return null;
  }
  const days = Number(text);
  if (!Number.isInteger(days) || days < 1 || days > MAX_WORKING_DAYS) {
    return null;
  }
  return days;
}

export function isoFromUtcParts(year, monthIndex0, day) {
  return toISODate(new Date(Date.UTC(year, monthIndex0, day)));
}

export function dayOfYearFromParts(year, monthIndex0, day) {
  return Math.floor((Date.UTC(year, monthIndex0, day) - Date.UTC(year, 0, 1)) / 86400000) + 1;
}

export function parseYearData(raw, year) {
  const str = String(raw).trim();
  const expected = daysInYear(year);
  if (str.length !== expected) {
    throw new Error(
      `API вернуло ${str.length} символов для ${year} года, ожидалось ${expected}.`,
    );
  }
  if (!/^[0-9]+$/.test(str)) {
    throw new Error(`В ответе API для ${year} года есть нецифровые символы.`);
  }
  return Array.from(str, (ch) => Number(ch));
}

// Офлайн-фолбэк: только суббота/воскресенье — выходной.
export function makeWeekendYearData(year) {
  return Array.from({ length: daysInYear(year) }, (_, i) => {
    const dow = new Date(Date.UTC(year, 0, 1 + i)).getUTCDay();
    return dow === 0 || dow === 6 ? DAY_OFF : DAY_WORKING;
  });
}

export function isWorkingType(type) {
  return type === DAY_WORKING || type === DAY_SHORTENED;
}

function calendarBlocks(type, iso, exclusions) {
  if (exclusions.has(iso)) {
    return 'manual';
  }
  if (type === DAY_OFF) {
    return 'off';
  }
  return null;
}

function isCalendarWorking(type, iso, exclusions) {
  return isWorkingType(type) && !exclusions.has(iso);
}

// Причины, по которым день пропущен, для объяснения пользователю.
export function skipReasons({ date, weekday, ruType, byType, mode, ruExclusions, byExclusions }) {
  const reasons = [];
  const isWeekend = weekday === 0 || weekday === 6;
  const check = (cc, type, exclusions) => {
    const blocker = calendarBlocks(type, date, exclusions);
    if (blocker === 'manual') {
      reasons.push(`Ручное исключение ${CALENDAR_LABELS[cc]}`);
    } else if (blocker === 'off') {
      reasons.push(
        isWeekend
          ? `Выходной/праздник ${CALENDAR_LABELS[cc]}`
          : `Праздник ${CALENDAR_LABELS[cc]}`,
      );
    }
  };
  if (mode === 'ru' || mode === 'joint') {
    check('ru', ruType, ruExclusions);
  }
  if (mode === 'by' || mode === 'joint') {
    check('by', byType, byExclusions);
  }
  if (reasons.length === 0) {
    reasons.push('Не рабочий день');
  }
  return reasons;
}

function missingYearError(year) {
  const error = new Error(`Нет данных календаря за ${year} год.`);
  error.code = 'MISSING_YEAR';
  error.missingYear = year;
  return error;
}

/**
 * Семантика: дата старта — это 1-й рабочий день, если она рабочая
 * в календаре режима; иначе 1-м считается первый такой день после старта.
 * Дедлайн = дата N-го дня, который двигает срок.
 * ru — только Россия, by — только Беларусь,
 * joint — день рабочий хотя бы в одной стране.
 * Стране день оплачивается, только если он рабочий у неё.
 * Сокращённый день рабочий. Ручное исключение гасит день только у своей страны.
 * В skipped — дни, которые не оплачены ни одной стране режима.
 *
 * @param {object} options
 * @param {string} options.start ISO-дата старта.
 * @param {number} options.workingDays Сколько рабочих дней насчитать (1..3660).
 * @param {'ru'|'by'|'joint'} options.mode Режим календаря.
 * @param {Map<number, number[]>} options.ruByYear Данные России по годам.
 * @param {Map<number, number[]>} options.byByYear Данные Беларуси по годам.
 * @param {Set<string>} [options.ruExclusions] Ручные выходные России (ISO).
 * @param {Set<string>} [options.byExclusions] Ручные выходные Беларуси (ISO).
 * @returns {{
 *   start: string,
 *   workingDays: number,
 *   mode: 'ru'|'by'|'joint',
 *   deadline: string,
 *   counted: {date: string, weekday: number, ruType: number|null, byType: number|null}[],
 *   ruCounted: string[],
 *   byCounted: string[],
 *   skipped: {date: string, weekday: number, ruType: number|null, byType: number|null, reasons: string[]}[],
 * }}
 */
export function calculate(options) {
  const {
    start,
    workingDays,
    mode,
    ruByYear,
    byByYear,
    ruExclusions = new Set(),
    byExclusions = new Set(),
  } = options;

  if (!['ru', 'by', 'joint'].includes(mode)) {
    throw new Error(`Неизвестный режим: ${mode}. Допустимо: ru, by, joint.`);
  }
  if (!Number.isInteger(workingDays) || workingDays < 1 || workingDays > MAX_WORKING_DAYS) {
    throw new Error(
      `Срок должен быть целым числом от 1 до ${MAX_WORKING_DAYS} рабочих дней.`,
    );
  }

  const needRu = mode === 'ru' || mode === 'joint';
  const needBy = mode === 'by' || mode === 'joint';
  let cursor = parseISODate(start);
  let remaining = workingDays;
  const counted = [];
  const ruCounted = [];
  const byCounted = [];
  const skipped = [];

  for (let step = 0; step < MAX_SCAN_STEPS; step += 1) {
    const year = cursor.getUTCFullYear();
    const iso = toISODate(cursor);
    const ruData = ruByYear.get(year);
    const byData = byByYear.get(year);
    if (needRu && !ruData) {
      throw missingYearError(year);
    }
    if (needBy && !byData) {
      throw missingYearError(year);
    }

    const ruType = ruData ? ruData[dayOfYear(cursor) - 1] : null;
    const byType = byData ? byData[dayOfYear(cursor) - 1] : null;
    const ruWorking = ruType !== null && isCalendarWorking(ruType, iso, ruExclusions);
    const byWorking = byType !== null && isCalendarWorking(byType, iso, byExclusions);
    const ruPaid = needRu && ruWorking;
    const byPaid = needBy && byWorking;

    if (ruPaid) {
      ruCounted.push(iso);
    }
    if (byPaid) {
      byCounted.push(iso);
    }

    if (ruPaid || byPaid) {
      counted.push({ date: iso, weekday: cursor.getUTCDay(), ruType, byType });
      remaining -= 1;
      if (remaining === 0) {
        return {
          start,
          workingDays,
          mode,
          deadline: iso,
          counted,
          ruCounted,
          byCounted,
          skipped,
        };
      }
    } else {
      skipped.push({
        date: iso,
        weekday: cursor.getUTCDay(),
        ruType,
        byType,
        reasons: skipReasons({
          date: iso,
          weekday: cursor.getUTCDay(),
          ruType,
          byType,
          mode,
          ruExclusions,
          byExclusions,
        }),
      });
    }
    cursor = addDays(cursor, 1);
  }
  throw new Error('Не удалось найти срок в пределах 100 лет — проверьте данные календаря.');
}

function parseExclusionList(value) {
  if (!value) {
    return [];
  }
  return value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .filter((iso) => {
      try {
        parseISODate(iso);
        return true;
      } catch {
        return false;
      }
    })
    .sort();
}

export function parseSearchParams(search) {
  const params = new URLSearchParams(search);
  const days = parseWorkingDays(params.get('days') ?? '') ?? 5;
  const rawMode = params.get('mode');
  const mode = ['ru', 'by', 'joint'].includes(rawMode) ? rawMode : 'joint';
  let start = params.get('start') || '';
  try {
    parseISODate(start);
  } catch {
    start = '';
  }
  return {
    start,
    days,
    mode,
    ruExclusions: parseExclusionList(params.get('exRu')),
    byExclusions: parseExclusionList(params.get('exBy')),
  };
}

export function buildSearchParams({ start, days, mode, ruExclusions = [], byExclusions = [] }) {
  const params = new URLSearchParams();
  if (start) {
    params.set('start', start);
  }
  params.set('days', String(days));
  params.set('mode', mode);
  if (ruExclusions.length > 0) {
    params.set('exRu', [...ruExclusions].sort().join(','));
  }
  if (byExclusions.length > 0) {
    params.set('exBy', [...byExclusions].sort().join(','));
  }
  return params.toString();
}
