import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DAY_OFF,
  DAY_SHORTENED,
  buildSearchParams,
  calculate,
  dayOfYear,
  dayOfYearFromParts,
  daysInYear,
  isoFromUtcParts,
  makeWeekendYearData,
  parseISODate,
  parseSearchParams,
  parseWorkingDays,
} from './calendar.js';

function blankYear(year) {
  return Array.from({ length: daysInYear(year) }, () => 0);
}

function withType(days, iso, type) {
  const next = days.slice();
  next[dayOfYear(parseISODate(iso)) - 1] = type;
  return next;
}

function yearMaps(spec) {
  const ruByYear = new Map();
  const byByYear = new Map();
  for (const [year, value] of Object.entries(spec)) {
    ruByYear.set(Number(year), value.ru);
    byByYear.set(Number(year), value.by);
  }
  return { ruByYear, byByYear };
}

const open2026 = yearMaps({
  2026: { ru: blankYear(2026), by: blankYear(2026) },
});

describe('calculate', () => {
  it('считает сокращённый день рабочим', () => {
    const maps = yearMaps({
      2026: {
        ru: withType(blankYear(2026), '2026-01-05', DAY_SHORTENED),
        by: blankYear(2026),
      },
    });

    const result = calculate({
      start: '2026-01-05',
      workingDays: 1,
      mode: 'ru',
      ...maps,
    });

    assert.equal(result.deadline, '2026-01-05');
    assert.deepEqual(
      result.counted.map((day) => day.date),
      ['2026-01-05'],
    );
    assert.equal(result.skipped.length, 0);
  });

  it('в режиме ru не сдвигает срок из-за праздника Беларуси, в режиме by — из-за праздника России', () => {
    const belarusHoliday = yearMaps({
      2026: {
        ru: blankYear(2026),
        by: withType(blankYear(2026), '2026-01-06', DAY_OFF),
      },
    });
    const russiaHoliday = yearMaps({
      2026: {
        ru: withType(blankYear(2026), '2026-01-06', DAY_OFF),
        by: blankYear(2026),
      },
    });

    assert.equal(
      calculate({ start: '2026-01-05', workingDays: 3, mode: 'ru', ...belarusHoliday }).deadline,
      '2026-01-07',
    );
    assert.equal(
      calculate({ start: '2026-01-05', workingDays: 3, mode: 'by', ...belarusHoliday }).deadline,
      '2026-01-08',
    );
    assert.equal(
      calculate({ start: '2026-01-05', workingDays: 3, mode: 'ru', ...russiaHoliday }).deadline,
      '2026-01-08',
    );
    assert.equal(
      calculate({ start: '2026-01-05', workingDays: 3, mode: 'by', ...russiaHoliday }).deadline,
      '2026-01-07',
    );
  });

  it('в joint выходной одной страны не гасит оплату и срок другой', () => {
    const russiaOff = yearMaps({
      2026: {
        ru: withType(blankYear(2026), '2026-01-06', DAY_OFF),
        by: blankYear(2026),
      },
    });
    const belarusOff = yearMaps({
      2026: {
        ru: blankYear(2026),
        by: withType(blankYear(2026), '2026-01-06', DAY_OFF),
      },
    });
    const bothOff = yearMaps({
      2026: {
        ru: withType(blankYear(2026), '2026-01-06', DAY_OFF),
        by: withType(blankYear(2026), '2026-01-06', DAY_OFF),
      },
    });
    const belarusShort = yearMaps({
      2026: {
        ru: withType(blankYear(2026), '2026-01-06', DAY_OFF),
        by: withType(blankYear(2026), '2026-01-06', DAY_SHORTENED),
      },
    });

    const ruHoliday = calculate({
      start: '2026-01-05',
      workingDays: 3,
      mode: 'joint',
      ...russiaOff,
    });
    assert.equal(ruHoliday.deadline, '2026-01-07');
    assert.deepEqual(ruHoliday.skipped, []);
    assert.deepEqual(ruHoliday.ruCounted, ['2026-01-05', '2026-01-07']);
    assert.deepEqual(ruHoliday.byCounted, ['2026-01-05', '2026-01-06', '2026-01-07']);

    const byHoliday = calculate({
      start: '2026-01-05',
      workingDays: 3,
      mode: 'joint',
      ...belarusOff,
    });
    assert.equal(byHoliday.deadline, '2026-01-07');
    assert.deepEqual(byHoliday.skipped, []);
    assert.deepEqual(byHoliday.ruCounted, ['2026-01-05', '2026-01-06', '2026-01-07']);
    assert.deepEqual(byHoliday.byCounted, ['2026-01-05', '2026-01-07']);

    const neither = calculate({
      start: '2026-01-05',
      workingDays: 3,
      mode: 'joint',
      ...bothOff,
    });
    assert.equal(neither.deadline, '2026-01-08');
    assert.deepEqual(
      neither.skipped.map((day) => day.date),
      ['2026-01-06'],
    );
    assert.deepEqual(neither.skipped[0].reasons, ['Праздник RU', 'Праздник BY']);
    assert.deepEqual(neither.ruCounted, ['2026-01-05', '2026-01-07', '2026-01-08']);
    assert.deepEqual(neither.byCounted, ['2026-01-05', '2026-01-07', '2026-01-08']);

    const shortened = calculate({
      start: '2026-01-05',
      workingDays: 2,
      mode: 'joint',
      ...belarusShort,
    });
    assert.equal(shortened.deadline, '2026-01-06');
    assert.deepEqual(shortened.skipped, []);
    assert.deepEqual(shortened.ruCounted, ['2026-01-05']);
    assert.deepEqual(shortened.byCounted, ['2026-01-05', '2026-01-06']);

    assert.equal(
      calculate({ start: '2026-01-05', workingDays: 3, mode: 'joint', ...open2026 }).deadline,
      '2026-01-07',
    );
  });

  it('ручное исключение RU гасит день только у России', () => {
    const paidToBy = calculate({
      start: '2026-01-05',
      workingDays: 2,
      mode: 'joint',
      ...open2026,
      ruExclusions: new Set(['2026-01-06']),
    });

    assert.equal(paidToBy.deadline, '2026-01-06');
    assert.deepEqual(paidToBy.skipped, []);
    assert.deepEqual(paidToBy.ruCounted, ['2026-01-05']);
    assert.deepEqual(paidToBy.byCounted, ['2026-01-05', '2026-01-06']);

    const closedForBoth = calculate({
      start: '2026-01-05',
      workingDays: 2,
      mode: 'joint',
      ...open2026,
      ruExclusions: new Set(['2026-01-06']),
      byExclusions: new Set(['2026-01-06']),
    });

    assert.equal(closedForBoth.deadline, '2026-01-07');
    assert.equal(closedForBoth.skipped.length, 1);
    assert.equal(closedForBoth.skipped[0].date, '2026-01-06');
    assert.deepEqual(closedForBoth.skipped[0].reasons, [
      'Ручное исключение RU',
      'Ручное исключение BY',
    ]);
    assert.deepEqual(closedForBoth.ruCounted, ['2026-01-05', '2026-01-07']);
    assert.deepEqual(closedForBoth.byCounted, ['2026-01-05', '2026-01-07']);
  });

  it('переходит через 31 декабря, если в Map есть следующий год', () => {
    const maps = yearMaps({
      2025: { ru: blankYear(2025), by: blankYear(2025) },
      2026: { ru: blankYear(2026), by: blankYear(2026) },
    });

    const result = calculate({
      start: '2025-12-29',
      workingDays: 5,
      mode: 'joint',
      ...maps,
    });

    assert.equal(result.deadline, '2026-01-02');
    assert.deepEqual(
      result.counted.map((day) => day.date),
      ['2025-12-29', '2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02'],
    );
  });

  it('бросает MISSING_YEAR, если следующего года нет в Map', () => {
    const maps = yearMaps({
      2025: { ru: blankYear(2025), by: blankYear(2025) },
    });

    assert.throws(
      () =>
        calculate({
          start: '2025-12-29',
          workingDays: 5,
          mode: 'ru',
          ...maps,
        }),
      (error) => error.code === 'MISSING_YEAR' && error.missingYear === 2026,
    );
  });
});

describe('parseWorkingDays и вспомогательные даты', () => {
  it('parseWorkingDays принимает только целые в диапазоне', () => {
    assert.equal(parseWorkingDays('22'), 22);
    assert.equal(parseWorkingDays(' 7 '), 7);
    assert.equal(parseWorkingDays('007'), 7);
    assert.equal(parseWorkingDays('3660'), 3660);
    assert.equal(parseWorkingDays('0'), null);
    assert.equal(parseWorkingDays('3661'), null);
    assert.equal(parseWorkingDays('abc'), null);
    assert.equal(parseWorkingDays(''), null);
    assert.equal(parseWorkingDays('1.5'), null);
    assert.equal(parseWorkingDays('12abc'), null);
    assert.equal(parseWorkingDays('-3'), null);
  });

  it('parseSearchParams отбрасывает days=12abc', () => {
    assert.equal(parseSearchParams('?days=12abc').days, 5);
  });

  it('dayOfYearFromParts совпадает с dayOfYear', () => {
    assert.equal(dayOfYearFromParts(2026, 0, 1), dayOfYear(parseISODate('2026-01-01')));
    assert.equal(dayOfYearFromParts(2028, 1, 29), dayOfYear(parseISODate('2028-02-29')));
    assert.equal(dayOfYearFromParts(2026, 11, 31), dayOfYear(parseISODate('2026-12-31')));
    assert.equal(dayOfYearFromParts(2028, 11, 31), dayOfYear(parseISODate('2028-12-31')));
  });

  it('isoFromUtcParts', () => {
    assert.equal(isoFromUtcParts(2026, 0, 5), '2026-01-05');
    assert.equal(isoFromUtcParts(2026, 0, 32), '2026-02-01');
  });
});

describe('сценарий из README', () => {
  const readmeDecember2026 = yearMaps({
    2026: {
      ru: makeWeekendYearData(2026),
      by: withType(makeWeekendYearData(2026), '2026-12-25', DAY_OFF),
    },
  });

  it('режим joint: сдача 30.12.2026, 22 засчитано, 8 пропущено; 25.12 рабочий для RU, не для BY', () => {
    const result = calculate({
      start: '2026-12-01',
      workingDays: 22,
      mode: 'joint',
      ...readmeDecember2026,
    });

    assert.equal(result.deadline, '2026-12-30');
    assert.equal(result.counted.length, 22);
    assert.equal(result.skipped.length, 8);
    assert.ok(result.ruCounted.includes('2026-12-25'));
    assert.ok(!result.byCounted.includes('2026-12-25'));
  });

  it('режим ru с теми же данными: та же сдача, праздник BY не сдвигает срок', () => {
    const result = calculate({
      start: '2026-12-01',
      workingDays: 22,
      mode: 'ru',
      ...readmeDecember2026,
    });

    assert.equal(result.deadline, '2026-12-30');
  });
});

describe('параметры ссылки', () => {
  it('собирает и разбирает start, days, mode=ru и exRu', () => {
    const query = buildSearchParams({
      start: '2026-03-02',
      days: 7,
      mode: 'ru',
      ruExclusions: ['2026-03-04', '2026-03-03'],
      byExclusions: ['2026-03-05'],
    });

    assert.equal(query.includes('exKz'), false);
    assert.equal(
      query,
      'start=2026-03-02&days=7&mode=ru&exRu=2026-03-03%2C2026-03-04&exBy=2026-03-05',
    );
    assert.deepEqual(parseSearchParams(query), {
      start: '2026-03-02',
      days: 7,
      mode: 'ru',
      ruExclusions: ['2026-03-03', '2026-03-04'],
      byExclusions: ['2026-03-05'],
    });
  });

  it('отбрасывает битую дату, чужой режим и неверный срок', () => {
    assert.deepEqual(parseSearchParams('?start=2026-02-31&days=0&mode=kz'), {
      start: '',
      days: 5,
      mode: 'joint',
      ruExclusions: [],
      byExclusions: [],
    });
  });
});
