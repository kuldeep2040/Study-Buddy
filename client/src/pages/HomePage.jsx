// Student home (matches the design): greeting + streak/exam chips → quote of the day → link messages →
// boosts from supporters (+ a toast when one arrives) → solo banner →
// daily-goal ring → subjects + big Start button → today's sessions → what's shared. 11 PM: day summary popup.
import { useState } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import { useStudySession } from '../hooks/useStudySession.js';
import { useSubjects } from '../hooks/useSubjects.js';
import { usePolledData } from '../hooks/usePolledData.js';
import { useTodayTotal } from '../hooks/useTodayTotal.js';
import { listMyLinks } from '../api/links.js';
import { getSettings } from '../api/settings.js';
import { getStreak } from '../api/stats.js';
import { liveStreak } from '../utils/streak.js';
import { greetingForNow, todayIst } from '../utils/format.js';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import StudyPanel from '../components/study/StudyPanel.jsx';
import SubjectEditor from '../components/study/SubjectEditor.jsx';
import Modal from '../components/ui/Modal.jsx';
import TodayCard from '../components/study/TodayCard.jsx';
import TransparencyNote from '../components/TransparencyNote.jsx';
import ExamCountdown from '../components/home/ExamCountdown.jsx';
import StreakChip from '../components/home/StreakChip.jsx';
import GoalCard from '../components/home/GoalCard.jsx';
import SoloBanner from '../components/home/SoloBanner.jsx';
import QuoteCard from '../components/home/QuoteCard.jsx';
import BoostList from '../components/home/BoostList.jsx';
import BoostToast from '../components/home/BoostToast.jsx';
import RevisionDueCard from '../components/home/RevisionDueCard.jsx';
import DaySummaryDialog from '../components/home/DaySummaryDialog.jsx';
import { useBoosts } from '../hooks/useBoosts.js';
import LinkNotices from '../components/links/LinkNotices.jsx';

export default function HomePage() {
  const { user } = useAuth();
  const study = useStudySession();
  const subjectsState = useSubjects();
  // Cache keys carry the date: days-left / "today counts" change at midnight (see api/cache.js).
  const istDay = todayIst();
  // Links re-check every minute, so a newly linked supporter appears without a refresh (rare event).
  const links = usePolledData(listMyLinks, { intervalMs: 60000, cacheKey: 'links' });
  const settings = usePolledData(getSettings, { intervalMs: 300000, cacheKey: `settings:${istDay}` });
  // The streak from the server (re-checked every 2 min); liveStreak() below adds today the moment
  // the running session pushes today's total over the bar.
  const streakData = usePolledData(getStreak, { intervalMs: 120000, cacheKey: `streak:${istDay}` });
  const [editingSubjects, setEditingSubjects] = useState(false);
  const [summary, setSummary] = useState(null); // the "Nice work!" popup after Stop
  const today = useTodayTotal(study.todaySessions, study.clockOffsetMs);
  // Only once today's sessions are loaded: before that today's total is 0, which would briefly say
  // "2h more today" even after studying.
  const streak = study.status === 'ready' ? liveStreak(streakData.data, today.totalMinutes) : null;
  const boosts = useBoosts({ soundEnabled: settings.data?.soundEnabled ?? true, showText: settings.data?.pushShowText ?? true });

  const firstName = user.name.split(' ')[0];
  // `failed` is checked FIRST: if the settings can't load, `settings.data` stays empty, and checking
  // "loading" first would show "Loading your day…" forever with no way to retry.
  const failed = study.status === 'error' || subjectsState.status === 'error' || (settings.status === 'error' && !settings.data);
  const loading = study.status === 'loading' || subjectsState.status === 'loading' || !settings.data;

  const supporters = links.data?.supporters ?? null;
  const hasSupporter = Boolean(supporters?.length);
  const locked = Boolean(settings.data?.requireSupporterBeforeStudy) && !hasSupporter;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          {greetingForNow()}, {firstName}
        </h1>
        <div className="flex flex-wrap gap-2">
          <StreakChip streak={streak} />
          {settings.data && <ExamCountdown examName={settings.data.examName} examDate={settings.data.examDate} />}
        </div>
      </div>

      <QuoteCard />

      {links.data && (
        <LinkNotices
          role="student"
          notices={links.data.notices}
          onDismissed={(id) => links.setData((d) => ({ ...d, notices: d.notices.filter((n) => n.linkId !== id) }))}
        />
      )}
      <BoostList boosts={boosts.boosts} total={boosts.total} replied={boosts.replied} onReply={boosts.reply} onDismiss={boosts.dismiss} />
      <BoostToast boost={boosts.fresh} onClose={boosts.closeFresh} onReply={boosts.reply} />
      {supporters && !hasSupporter && !locked && <SoloBanner />}
      <RevisionDueCard />

      {failed ? (
        <Card className="space-y-3 text-center">
          <p className="text-ink-soft">{study.error || subjectsState.error || 'Could not load your settings.'}</p>
          <Button
            onClick={() => {
              if (study.status === 'error') study.retry();
              if (subjectsState.status === 'error') subjectsState.retry();
              settings.refresh();
            }}
          >
            Try again
          </Button>
        </Card>
      ) : loading ? (
        <Card className="flex items-center justify-center gap-3 py-12 text-muted">
          <Spinner className="h-5 w-5 text-accent" /> Loading your day…
        </Card>
      ) : (
        <>
          <StudyPanel
            study={study}
            subjects={subjectsState.subjects}
            topicsOnly={subjectsState.topicsOnly}
            settings={settings.data}
            locked={locked}
            onEditSubjects={() => setEditingSubjects(true)}
            summary={summary}
            onSummary={setSummary}
          />
          {/* "Edit" on the subject chips: a popup (owner, 2026-12-20), so Home doesn't grow. */}
          <Modal
            open={editingSubjects && !study.activeSession}
            title={subjectsState.topicsOnly ? 'Your topics' : 'Your subjects'}
            onClose={() => setEditingSubjects(false)}
            testId="subjects-popup"
          >
            <SubjectEditor subjectsState={subjectsState} />
          </Modal>
          <GoalCard totalMinutes={today.totalMinutes} goalMinutes={settings.data.dailyGoalMinutes} />

          <TodayCard sessions={study.todaySessions} now={today.now} />
        </>
      )}

      <TransparencyNote supporters={supporters} />

      {/* 11 PM day summary (private to the student). Decides by itself when to open, but waits for the
          session popup to be closed (never two popups at once). */}
      {settings.data && (
        <DaySummaryDialog
          enabled={settings.data.nightSummaryEnabled}
          ready={study.status === 'ready' && Boolean(streak) && !summary && !study.endedElsewhere}
          running={Boolean(study.activeSession)}
          todayMinutes={today.totalMinutes}
          goalMinutes={settings.data.dailyGoalMinutes}
          streak={streak}
          clockOffsetMs={study.clockOffsetMs}
        />
      )}
    </div>
  );
}
