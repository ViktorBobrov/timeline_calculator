import {
  MAX_WORKING_DAYS,
  buildSearchParams,
  parseSearchParams,
  parseWorkingDays,
} from './calendar.js';

const DAYS_ERROR_TEXT = `Срок должен быть целым числом от 1 до ${MAX_WORKING_DAYS} рабочих дней.`;

export function readInitialParams(search = window.location.search) {
  const parsed = parseSearchParams(search);
  return { ...parsed, days: String(parsed.days) };
}

export function getDaysError(daysString) {
  return parseWorkingDays(daysString) === null ? DAYS_ERROR_TEXT : null;
}

export function toggleIsoInList(list, iso) {
  if (list.includes(iso)) {
    return list.filter((date) => date !== iso);
  }
  return [...list, iso].sort();
}

export function serializeForm(form) {
  return buildSearchParams({
    ...form,
    days: parseWorkingDays(form.days) ?? form.days,
  });
}

export function getRequestKey(calcParams) {
  return serializeForm(calcParams);
}

export function buildShareUrl(form, baseUrl) {
  return `${baseUrl}?${serializeForm(form)}`;
}