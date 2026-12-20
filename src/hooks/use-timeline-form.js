import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { createInitialState, timelineFormReducer } from '../lib/timeline-form.js';
import {
  buildShareUrl,
  getDaysError,
  readInitialParams,
  serializeForm,
} from '../lib/timeline-params.js';

const DAYS_DEBOUNCE_MS = 350;

export function useTimelineForm() {
  const [state, dispatch] = useReducer(timelineFormReducer, undefined, () =>
    createInitialState(readInitialParams()),
  );
  const [baseUrl] = useState(
    () => `${window.location.origin}${window.location.pathname}`,
  );
  const { form, committedDays } = state;

  useEffect(() => {
    if (form.days === committedDays) {
      return undefined;
    }
    const timer = setTimeout(() => {
      dispatch({ type: 'commitDays' });
    }, DAYS_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [form.days, committedDays]);

  const calcParams = useMemo(
    () => ({
      start: form.start,
      days: committedDays,
      mode: form.mode,
      ruExclusions: form.ruExclusions,
      byExclusions: form.byExclusions,
    }),
    [form.start, form.mode, form.ruExclusions, form.byExclusions, committedDays],
  );

  useEffect(() => {
    const nextUrl = `${window.location.pathname}?${serializeForm(calcParams)}`;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [calcParams]);

  const changeStart = useCallback((value) => {
    dispatch({ type: 'patch', partial: { start: value } });
  }, []);
  const changeMode = useCallback((value) => {
    dispatch({ type: 'patch', partial: { mode: value } });
  }, []);
  const changeDays = useCallback((value) => {
    dispatch({ type: 'typeDays', value });
  }, []);
  const commitDays = useCallback(() => {
    dispatch({ type: 'commitDays' });
  }, []);
  const toggleRu = useCallback((iso) => {
    dispatch({ type: 'toggleExclusion', country: 'ru', iso });
  }, []);
  const toggleBy = useCallback((iso) => {
    dispatch({ type: 'toggleExclusion', country: 'by', iso });
  }, []);

  return {
    form,
    calcParams,
    daysError: getDaysError(committedDays),
    shareUrl: buildShareUrl(form, baseUrl),
    changeStart,
    changeMode,
    changeDays,
    commitDays,
    toggleRu,
    toggleBy,
  };
}