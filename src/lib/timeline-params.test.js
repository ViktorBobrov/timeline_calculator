import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildShareUrl,
  getDaysError,
  readInitialParams,
  serializeForm,
  toggleIsoInList,
} from './timeline-params.js';

describe('timeline-params', () => {
  it('readInitialParams нормализует битый query', () => {
    assert.deepEqual(readInitialParams('?days=99999&mode=foo'), {
      start: '',
      days: '5',
      mode: 'joint',
      ruExclusions: [],
      byExclusions: [],
    });
  });

  it('readInitialParams разбирает полный query', () => {
    assert.deepEqual(readInitialParams('?start=2026-03-02&days=7&mode=ru&exRu=2026-03-04'), {
      start: '2026-03-02',
      days: '7',
      mode: 'ru',
      ruExclusions: ['2026-03-04'],
      byExclusions: [],
    });
  });

  it('toggleIsoInList', () => {
    const first = ['2026-01-01'];
    assert.deepEqual(toggleIsoInList(first, '2026-01-01'), []);
    assert.deepEqual(first, ['2026-01-01']);
    assert.deepEqual(toggleIsoInList(['2026-01-02'], '2026-01-01'), [
      '2026-01-01',
      '2026-01-02',
    ]);
  });

  it('getDaysError', () => {
    assert.equal(getDaysError('22'), null);
    assert.ok(getDaysError('0'));
    assert.ok(getDaysError(''));
  });

  it('serializeForm нормализует days', () => {
    const query = serializeForm({
      start: '2026-01-01',
      days: '05',
      mode: 'joint',
      ruExclusions: [],
      byExclusions: [],
    });
    assert.ok(query.includes('days=5'));
    const invalid = serializeForm({
      start: '',
      days: 'abc',
      mode: 'joint',
      ruExclusions: [],
      byExclusions: [],
    });
    assert.ok(invalid.includes('days=abc'));
  });

  it('buildShareUrl', () => {
    const url = buildShareUrl(
      {
        start: '2026-12-01',
        days: '22',
        mode: 'joint',
        ruExclusions: [],
        byExclusions: [],
      },
      'http://localhost:5173/',
    );
    assert.equal(
      url,
      'http://localhost:5173/?start=2026-12-01&days=22&mode=joint',
    );
  });
});