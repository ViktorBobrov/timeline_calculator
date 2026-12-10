import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatRuDateLong } from './format.js';

describe('formatRuDateLong', () => {
  it('форматирует дату по-русски в UTC', () => {
    assert.equal(formatRuDateLong('2026-12-30'), '30 декабря 2026 г.');
  });
});