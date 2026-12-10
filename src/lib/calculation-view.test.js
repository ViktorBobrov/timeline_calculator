import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { deriveCalculationView } from './calculation-view.js';

const calcParams = {
  start: '2026-01-01',
  days: '5',
  mode: 'joint',
  ruExclusions: [],
  byExclusions: [],
};

const key = 'start=2026-01-01&days=5&mode=joint';

const readyData = {
  result: { deadline: '2026-01-07', counted: [], skipped: [] },
  usedFallback: false,
  ruByYear: new Map(),
  byByYear: new Map(),
  params: calcParams,
};

describe('deriveCalculationView', () => {
  it('idle без start', () => {
    const view = deriveCalculationView(
      { ...calcParams, start: '' },
      key,
      null,
    );
    assert.equal(view.status, 'idle');
  });

  it('invalid при плохих days', () => {
    const view = deriveCalculationView(
      { ...calcParams, days: 'abc' },
      key,
      null,
    );
    assert.equal(view.status, 'invalid');
  });

  it('ready при совпадении ключа', () => {
    const view = deriveCalculationView(calcParams, key, {
      key,
      status: 'ready',
      data: readyData,
      errorText: '',
    });
    assert.equal(view.status, 'ready');
    assert.equal(view.data, readyData);
  });

  it('error при совпадении ключа и ошибке', () => {
    const view = deriveCalculationView(calcParams, key, {
      key,
      status: 'error',
      data: null,
      errorText: 'fail',
    });
    assert.equal(view.status, 'error');
    assert.equal(view.errorText, 'fail');
  });

  it('loading со stale data', () => {
    const otherKey = 'start=2026-02-01&days=5&mode=joint';
    const view = deriveCalculationView(
      { ...calcParams, start: '2026-02-01' },
      otherKey,
      {
        key,
        status: 'ready',
        data: readyData,
        errorText: '',
      },
    );
    assert.equal(view.status, 'loading');
    assert.equal(view.data, readyData);
    assert.equal(view.isRefreshing, true);
  });

  it('loading без stale после error', () => {
    const otherKey = 'start=2026-02-01&days=5&mode=joint';
    const view = deriveCalculationView(
      { ...calcParams, start: '2026-02-01' },
      otherKey,
      {
        key,
        status: 'error',
        data: null,
        errorText: 'x',
      },
    );
    assert.equal(view.status, 'loading');
    assert.equal(view.data, null);
    assert.equal(view.isRefreshing, false);
  });
});