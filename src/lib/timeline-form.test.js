import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createInitialState, timelineFormReducer } from './timeline-form.js';
import { readInitialParams } from './timeline-params.js';

const initial = createInitialState(
  readInitialParams('?start=2026-01-01&days=5&mode=joint'),
);

describe('timelineFormReducer', () => {
  it('typeDays меняет только form.days', () => {
    const next = timelineFormReducer(initial, { type: 'typeDays', value: '10' });
    assert.equal(next.form.days, '10');
    assert.equal(next.committedDays, '5');
  });

  it('commitDays выравнивает committedDays', () => {
    const typed = timelineFormReducer(initial, { type: 'typeDays', value: '10' });
    const committed = timelineFormReducer(typed, { type: 'commitDays' });
    assert.equal(committed.committedDays, '10');
    const again = timelineFormReducer(committed, { type: 'commitDays' });
    assert.equal(again, committed);
  });

  it('patch фиксирует committedDays и меняет start', () => {
    const typed = timelineFormReducer(initial, { type: 'typeDays', value: '99' });
    const patched = timelineFormReducer(typed, {
      type: 'patch',
      partial: { start: '2026-02-01' },
    });
    assert.equal(patched.form.start, '2026-02-01');
    assert.equal(patched.committedDays, '99');
  });

  it('toggleExclusion для ru и by', () => {
    const ru = timelineFormReducer(initial, {
      type: 'toggleExclusion',
      country: 'ru',
      iso: '2026-01-03',
    });
    assert.deepEqual(ru.form.ruExclusions, ['2026-01-03']);
    const by = timelineFormReducer(initial, {
      type: 'toggleExclusion',
      country: 'by',
      iso: '2026-01-04',
    });
    assert.deepEqual(by.form.byExclusions, ['2026-01-04']);
  });

  it('неизвестный action не меняет state', () => {
    assert.equal(timelineFormReducer(initial, { type: 'unknown' }), initial);
  });
});