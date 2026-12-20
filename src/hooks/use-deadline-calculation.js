import { useEffect, useMemo, useState } from 'react';
import { parseWorkingDays } from '../lib/calendar.js';
import { deriveCalculationView } from '../lib/calculation-view.js';
import { loadDeadlineWithCalendars } from '../lib/load-calendars.js';
import { getRequestKey } from '../lib/timeline-params.js';

export function useDeadlineCalculation(calcParams) {
  const [requestState, setRequestState] = useState(null);
  const requestKey = useMemo(() => getRequestKey(calcParams), [calcParams]);

  useEffect(() => {
    const workingDays = parseWorkingDays(calcParams.days);
    if (!calcParams.start || workingDays === null) {
      return undefined;
    }
    const controller = new AbortController();
    const key = getRequestKey(calcParams);

    loadDeadlineWithCalendars({
      start: calcParams.start,
      workingDays,
      mode: calcParams.mode,
      ruExclusions: calcParams.ruExclusions,
      byExclusions: calcParams.byExclusions,
      signal: controller.signal,
    })
      .then((loaded) => {
        if (controller.signal.aborted) {
          return;
        }
        setRequestState({
          key,
          status: 'ready',
          data: { ...loaded, params: calcParams },
          errorText: '',
        });
      })
      .catch((error) => {
        if (controller.signal.aborted) {
          return;
        }
        setRequestState({
          key,
          status: 'error',
          data: null,
          errorText:
            error instanceof Error ? error.message : 'Не удалось посчитать срок.',
        });
      });

    return () => {
      controller.abort();
    };
  }, [calcParams]);

  return useMemo(
    () => deriveCalculationView(calcParams, requestKey, requestState),
    [calcParams, requestKey, requestState],
  );
}