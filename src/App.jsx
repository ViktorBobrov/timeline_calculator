import { useEffect, useRef, useState } from 'react';
import CopyLink from './components/CopyLink.jsx';
import CountryCalendars from './components/CountryCalendars.jsx';
import DeadlineStatus from './components/DeadlineStatus.jsx';
import Legend from './components/Legend.jsx';
import SkipList from './components/SkipList.jsx';
import StartForm from './components/StartForm.jsx';
import { buildSearchParams, calculate, parseISODate, parseSearchParams } from './lib/calendar.js';
import { fetchYear } from './lib/isdayoff.js';
import { applyTheme, readTheme, storeTheme, THEMES } from './lib/theme.js';

const YEAR_SPAN_LIMIT = 10;

function readForm() {
  const initial = parseSearchParams(window.location.search);
  return { ...initial, days: String(initial.days) };
}

function workingDaysOf(days) {
  const workingDays = Number.parseInt(days, 10);
  if (!Number.isInteger(workingDays) || workingDays < 1 || workingDays > 3660) {
    return null;
  }
  return workingDays;
}

function toggleDate(dates, iso) {
  if (dates.includes(iso)) {
    return dates.filter((date) => date !== iso);
  }
  return [...dates, iso].sort();
}

export default function App() {
  const [form, setForm] = useState(readForm);
  const [status, setStatus] = useState(() => (readForm().start ? 'loading' : 'idle'));
  const [result, setResult] = useState(null);
  const [calendars, setCalendars] = useState(null);
  const [errorText, setErrorText] = useState('');
  const [fallback, setFallback] = useState(false);
  const [copyState, setCopyState] = useState('idle');
  const [theme, setTheme] = useState(readTheme);
  const linkRef = useRef(null);

  function selectTheme(next) {
    if (!THEMES.some((item) => item.id === next)) {
      return;
    }
    setTheme(next);
    applyTheme(next);
    storeTheme(next);
  }

  function commit(partial) {
    const next = { ...form, ...partial };
    const workingDays = workingDaysOf(next.days);
    setForm(next);
    setResult(null);
    setCalendars(null);
    setFallback(false);
    setCopyState('idle');
    if (!next.start) {
      setStatus('idle');
      setErrorText('');
      return;
    }
    if (workingDays === null) {
      setStatus('error');
      setErrorText('Срок должен быть целым числом от 1 до 3660 рабочих дней.');
      return;
    }
    setStatus('loading');
    setErrorText('');
  }

  useEffect(() => {
    const workingDays = workingDaysOf(form.days);
    const query = buildSearchParams({
      ...form,
      days: workingDays ?? form.days,
    });
    const nextUrl = `${window.location.pathname}?${query}`;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [form]);

  useEffect(() => {
    if (status !== 'loading') {
      return undefined;
    }
    const workingDays = workingDaysOf(form.days);
    if (!form.start || workingDays === null) {
      return undefined;
    }

    let cancelled = false;

    async function run() {
      const startYear = parseISODate(form.start).getUTCFullYear();
      const limitYear = startYear + YEAR_SPAN_LIMIT;
      const ruByYear = new Map();
      const byByYear = new Map();
      let usedFallback = false;

      async function ensureYear(year) {
        if (year > limitYear) {
          throw new Error(`Календарь дальше ${limitYear} года не загружаем.`);
        }
        const [ru, by] = await Promise.all([fetchYear('ru', year), fetchYear('by', year)]);
        ruByYear.set(year, ru.days);
        byByYear.set(year, by.days);
        if (ru.fallback || by.fallback) {
          usedFallback = true;
        }
      }

      await ensureYear(startYear);
      let deadlineResult;
      for (let attempt = 0; attempt < YEAR_SPAN_LIMIT; attempt += 1) {
        try {
          deadlineResult = calculate({
            start: form.start,
            workingDays,
            mode: form.mode,
            ruByYear,
            byByYear,
            ruExclusions: new Set(form.ruExclusions),
            byExclusions: new Set(form.byExclusions),
          });
          break;
        } catch (error) {
          if (error.code === 'MISSING_YEAR') {
            await ensureYear(error.missingYear);
            continue;
          }
          throw error;
        }
      }
      if (!deadlineResult) {
        throw new Error(`Календарь дальше ${limitYear} года не загружаем.`);
      }
      return { deadlineResult, usedFallback, ruByYear, byByYear };
    }

    run()
      .then((loaded) => {
        if (!cancelled) {
          setResult(loaded.deadlineResult);
          setCalendars({ ru: loaded.ruByYear, by: loaded.byByYear });
          setFallback(loaded.usedFallback);
          setErrorText('');
          setStatus('ready');
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setResult(null);
          setCalendars(null);
          setFallback(false);
          setErrorText(error instanceof Error ? error.message : 'Не удалось посчитать срок.');
          setStatus('error');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [form, status]);

  useEffect(() => {
    if (copyState === 'manual' && linkRef.current) {
      linkRef.current.focus();
      linkRef.current.select();
    }
  }, [copyState]);

  async function copyLink() {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        setCopyState('manual');
      }
    }, 1000);
    try {
      await navigator.clipboard.writeText(window.location.href);
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        setCopyState('copied');
      }
    } catch {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        setCopyState('manual');
      }
    }
  }

  function toggleExclusion(key, iso) {
    commit({ [key]: toggleDate(form[key], iso) });
  }

  const ruCountedDates = new Set(result ? result.ruCounted : []);
  const byCountedDates = new Set(result ? result.byCounted : []);

  return (
    <main className="page">
      <h1>Калькулятор рабочих сроков</h1>
      <p className="lead">
        Считает дату сдачи по производственному календарю России, Беларуси или по дням, которые
        рабочие хотя бы в одной из стран.
      </p>
      <label className="theme-switch">
        Оформление
        <select
          value={theme}
          onChange={(event) => {
            selectTheme(event.target.value);
          }}
        >
          {THEMES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      <StartForm start={form.start} days={form.days} mode={form.mode} onChange={commit} />
      <DeadlineStatus status={status} errorText={errorText} fallback={fallback} result={result} />
      {status === 'ready' && result && calendars && (
        <>
          <CountryCalendars
            start={form.start}
            deadline={result.deadline}
            ruCountedDates={ruCountedDates}
            byCountedDates={byCountedDates}
            ruDays={calendars.ru}
            byDays={calendars.by}
            ruExclusions={form.ruExclusions}
            byExclusions={form.byExclusions}
            onToggleRu={(iso) => {
              toggleExclusion('ruExclusions', iso);
            }}
            onToggleBy={(iso) => {
              toggleExclusion('byExclusions', iso);
            }}
          />
          <Legend />
          <SkipList skipped={result.skipped} />
        </>
      )}
      <CopyLink copyState={copyState} linkRef={linkRef} onCopy={copyLink} />
    </main>
  );
}
