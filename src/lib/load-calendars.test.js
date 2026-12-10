import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DAY_OFF, daysInYear } from './calendar.js';
import { loadDeadlineWithCalendars } from './load-calendars.js';

function blankYear(year) {
  return Array.from({ length: daysInYear(year) }, () => 0);
}

function offYear(year) {
  return Array.from({ length: daysInYear(year) }, () => DAY_OFF);
}

describe('loadDeadlineWithCalendars', () => {
  it('обычный расчёт joint', async () => {
    const calls = [];
    const fetchYearImpl = async (cc, year) => {
      calls.push(`${cc}:${year}`);
      return { days: blankYear(year), fallback: false };
    };

    const loaded = await loadDeadlineWithCalendars({
      start: '2026-01-05',
      workingDays: 3,
      mode: 'joint',
      fetchYearImpl,
    });

    assert.equal(loaded.result.deadline, '2026-01-07');
    assert.deepEqual(calls.sort(), ['by:2026', 'ru:2026']);
  });

  it('догружает следующий год', async () => {
    const fetchYearImpl = async (cc, year) => ({
      days: blankYear(year),
      fallback: false,
    });

    const loaded = await loadDeadlineWithCalendars({
      start: '2025-12-29',
      workingDays: 5,
      mode: 'joint',
      fetchYearImpl,
    });

    assert.equal(loaded.result.deadline, '2026-01-02');
    assert.ok(loaded.ruByYear.has(2026));
  });

  it('граница лимита: 3660 рабочих дней при полностью рабочем годе', async () => {
    const fetchYearImpl = async (cc, year) => ({
      days: blankYear(year),
      fallback: false,
    });

    const loaded = await loadDeadlineWithCalendars({
      start: '2026-01-01',
      workingDays: 3660,
      mode: 'joint',
      fetchYearImpl,
    });

    assert.equal(parseInt(loaded.result.deadline.slice(0, 4), 10), 2036);
  });

  it('превышение лимита лет', async () => {
    const fetchYearImpl = async (cc, year) => ({
      days: offYear(year),
      fallback: false,
    });

    await assert.rejects(
      () =>
        loadDeadlineWithCalendars({
          start: '2026-01-01',
          workingDays: 1,
          mode: 'ru',
          fetchYearImpl,
        }),
      (error) =>
        error instanceof Error &&
        error.message === 'Календарь дальше 2036 года не загружаем.',
    );
  });

  it('usedFallback при fallback от API', async () => {
    const fetchYearImpl = async (cc) => ({
      days: blankYear(2026),
      fallback: cc === 'ru',
    });

    const withFallback = await loadDeadlineWithCalendars({
      start: '2026-01-05',
      workingDays: 1,
      mode: 'ru',
      fetchYearImpl,
    });
    assert.equal(withFallback.usedFallback, true);

    const fetchYearImplOk = async () => ({
      days: blankYear(2026),
      fallback: false,
    });
    const withoutFallback = await loadDeadlineWithCalendars({
      start: '2026-01-05',
      workingDays: 1,
      mode: 'ru',
      fetchYearImpl: fetchYearImplOk,
    });
    assert.equal(withoutFallback.usedFallback, false);
  });

  it('отмена через AbortSignal', async () => {
    const controller = new AbortController();
    controller.abort();

    await assert.rejects(
      () =>
        loadDeadlineWithCalendars({
          start: '2026-01-05',
          workingDays: 1,
          mode: 'joint',
          signal: controller.signal,
          fetchYearImpl: async () => ({ days: blankYear(2026), fallback: false }),
        }),
      (error) => error.name === 'AbortError',
    );
  });

});