// Student home: greeting + streak/exam line → the latest boost as one slim line (the others are under
// the bell) → the study sheet (today's goal, subjects, Start; or the running timer), so high that Start
// is never pushed off the screen → link messages → solo banner → notifications off → revisions due → today's sessions → quote →
// what's shared. 11 PM: day summary popup.
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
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
import Spinner from '../components/ui/Spinner.jsx';
import StudyPanel from '../components/study/StudyPanel.jsx';
import SubjectEditor from '../components/study/SubjectEditor.jsx';
import Popup from '../components/ui/Popup.jsx';
import TodayCard from '../components/study/TodayCard.jsx';
import TransparencyNote from '../components/TransparencyNote.jsx';
import ExamCountdown from '../components/home/ExamCountdown.jsx';
import StreakChip from '../components/home/StreakChip.jsx';
import GoalCard from '../components/home/GoalCard.jsx';
import SoloBanner from '../components/home/SoloBanner.jsx';
import QuoteCard from '../components/home/QuoteCard.jsx';
import NotificationsOffLine from '../components/home/NotificationsOffLine.jsx';
import BoostLine from '../components/boosts/BoostLine.jsx';
import RevisionDueCard from '../components/home/RevisionDueCard.jsx';
import DaySummaryDialog from '../components/home/DaySummaryDialog.jsx';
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

  const firstName = user.name.split(' ')[0];
  // `failed` is checked FIRST: if the settings can't load, `settings.data` stays empty, and checking
  // "loading" first would show "Loading your day…" forever with no way to retry.
  const failed = study.status === 'error' || subjectsState.status === 'error' || (settings.status === 'error' && !settings.data);
  const loading = study.status === 'loading' || subjectsState.status === 'loading' || !settings.data;

  const supporters = links.data?.supporters ?? null;
  const hasSupporter = Boolean(supporters?.length);
  const locked = Boolean(settings.data?.requireSupporterBeforeStudy) && !hasSupporter;

  return (
    <VStack gap={6}>
      <VStack gap={1}>
        <Heading level={1}>
          {greetingForNow()}, {firstName}
        </Heading>
        <HStack gap={4} wrap="wrap" className="gap-y-1!">
          <StreakChip streak={streak} />
          {settings.data && <ExamCountdown examName={settings.data.examName} examDate={settings.data.examDate} />}
        </HStack>
      </VStack>

      <BoostLine />

      <Card className="main-tile" data-testid="study-sheet">
        {failed ? (
          <VStack gap={3} hAlign="start">
            <Text>{study.error || subjectsState.error || 'Could not load your settings.'}</Text>
            <Button
              variant="primary"
              label="Try again"
              onClick={() => {
                if (study.status === 'error') study.retry();
                if (subjectsState.status === 'error') subjectsState.retry();
                settings.refresh();
              }}
            />
          </VStack>
        ) : loading ? (
          // About as tall as the loaded sheet, so what's below doesn't jump
          <HStack gap={3} vAlign="center" hAlign="center" minHeight={352}>
            <Spinner className="h-5 w-5 text-(--color-icon-accent)" />
            <Text color="secondary">Loading your day…</Text>
          </HStack>
        ) : (
          <StudyPanel
            goal={<GoalCard totalMinutes={today.totalMinutes} goalMinutes={settings.data.dailyGoalMinutes} />}
            study={study}
            subjects={subjectsState.subjects}
            topicsOnly={subjectsState.topicsOnly}
            settings={settings.data}
            locked={locked}
            onEditSubjects={() => setEditingSubjects(true)}
            summary={summary}
            onSummary={setSummary}
          />
        )}
      </Card>

      {links.data && (
        <LinkNotices
          role="student"
          notices={links.data.notices}
          onDismissed={(id) => links.setData((d) => ({ ...d, notices: d.notices.filter((n) => n.linkId !== id) }))}
        />
      )}
      {supporters && !hasSupporter && !locked && <SoloBanner />}
      {study.status === 'ready' && !study.activeSession && <NotificationsOffLine />}
      <RevisionDueCard />

      {!failed && !loading && (
        <>
          <TodayCard sessions={study.todaySessions} now={today.now} />
          {/* "Edit" on the subject chips: a popup (owner, 2026-12-20), so Home doesn't grow. */}
          <Popup
            open={editingSubjects && !study.activeSession}
            title={subjectsState.topicsOnly ? 'Your topics' : 'Your subjects'}
            onClose={() => setEditingSubjects(false)}
            testId="subjects-popup"
          >
            <SubjectEditor subjectsState={subjectsState} />
          </Popup>
        </>
      )}

      <QuoteCard />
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
    </VStack>
  );
}
