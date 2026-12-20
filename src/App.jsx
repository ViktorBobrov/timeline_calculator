import CopyLink from './components/CopyLink.jsx';
import CountryCalendars from './components/CountryCalendars.jsx';
import DeadlineStatus from './components/DeadlineStatus.jsx';
import Legend from './components/Legend.jsx';
import SkipList from './components/SkipList.jsx';
import StartForm from './components/StartForm.jsx';
import ThemeSwitcher from './components/ThemeSwitcher.jsx';
import { useCopyLink } from './hooks/use-copy-link.js';
import { useDeadlineCalculation } from './hooks/use-deadline-calculation.js';
import { useThemePreference } from './hooks/use-theme-preference.js';
import { useTimelineForm } from './hooks/use-timeline-form.js';

export default function App() {
  const timeline = useTimelineForm();
  const calculation = useDeadlineCalculation(timeline.calcParams);
  const { theme, themes, selectTheme } = useThemePreference();
  const copy = useCopyLink(timeline.shareUrl);

  const { status, data, errorText, isRefreshing } = calculation;
  const result = data?.result ?? null;

  return (
    <main className="page" aria-busy={status === 'loading'}>
      <h1>Калькулятор рабочих сроков</h1>
      <p className="lead">
        Считает дату сдачи по производственному календарю России, Беларуси или по дням, которые
        рабочие хотя бы в одной из стран.
      </p>
      <ThemeSwitcher theme={theme} themes={themes} onChange={selectTheme} />
      <StartForm
        start={timeline.form.start}
        days={timeline.form.days}
        mode={timeline.form.mode}
        daysError={timeline.daysError}
        onStartChange={timeline.changeStart}
        onDaysChange={timeline.changeDays}
        onDaysCommit={timeline.commitDays}
        onModeChange={timeline.changeMode}
      />
      <DeadlineStatus
        status={status}
        errorText={errorText}
        fallback={data?.usedFallback ?? false}
        result={result}
        isRefreshing={isRefreshing}
      />
      {data && (
        <>
          <CountryCalendars
            data={data}
            onToggleRu={timeline.toggleRu}
            onToggleBy={timeline.toggleBy}
            isRefreshing={isRefreshing}
          />
          <Legend />
          <SkipList skipped={data.result.skipped} />
        </>
      )}
      <CopyLink
        copyState={copy.copyState}
        linkRef={copy.linkRef}
        onCopy={copy.copyLink}
        shareUrl={timeline.shareUrl}
      />
    </main>
  );
}