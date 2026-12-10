import { parseWorkingDays } from './calendar.js';

export function deriveCalculationView(calcParams, requestKey, requestState) {
  if (!calcParams.start) {
    return { status: 'idle', data: null, errorText: '', isRefreshing: false };
  }
  if (parseWorkingDays(calcParams.days) === null) {
    return { status: 'invalid', data: null, errorText: '', isRefreshing: false };
  }
  if (requestState?.key === requestKey) {
    if (requestState.status === 'ready') {
      return {
        status: 'ready',
        data: requestState.data,
        errorText: '',
        isRefreshing: false,
      };
    }
    return {
      status: 'error',
      data: null,
      errorText: requestState.errorText,
      isRefreshing: false,
    };
  }
  const staleData = requestState?.status === 'ready' ? requestState.data : null;
  return {
    status: 'loading',
    data: staleData,
    errorText: '',
    isRefreshing: staleData !== null,
  };
}