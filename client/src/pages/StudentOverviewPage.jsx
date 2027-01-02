// Supporter's READ-ONLY view of one student. Always on top: the main tile (live status,
// today vs goal, last session), notifications On / Off and "Send a boost". The rest is in tabs (owner, 2026-12-14, "make it organised"):
//   Overview (exam countdown, this week, Telegram, Stop following) · Calendar · Revision · Mock tests · History
// If the link ended (e.g. stopped following on another device), the server answers 404 and we show a friendly message.
import { useCallback, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Link } from '@astryxdesign/core/Link';
import { VStack } from '@astryxdesign/core/VStack';
import { getStudentHistory, getStudentOverview } from '../api/supporter.js';
import { endLink } from '../api/links.js';
import { getErrorMessage } from '../api/client.js';
import { usePolledData } from '../hooks/usePolledData.js';
import { useWeekHistory } from '../hooks/useWeekHistory.js';
import { buildWeekStats } from '../utils/week.js';
import { recentDailyAverage } from '../utils/examCountdown.js';
import { daysUntil, istDateString } from '../utils/format.js';
import ConfirmPopup from '../components/ui/ConfirmPopup.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import Icon from '../components/ui/Icon.jsx';
import HistoryList from '../components/history/HistoryList.jsx';
import TabStatus from '../components/supporter/TabStatus.jsx';
import NotificationStatus from '../components/supporter/NotificationStatus.jsx';
import StudentHeader from '../components/supporter/StudentHeader.jsx';
import TodayProgressCard from '../components/supporter/TodayProgressCard.jsx';
import WeekCard from '../components/supporter/WeekCard.jsx';
import TelegramUpdatesCard from '../components/supporter/TelegramUpdatesCard.jsx';
import SendBoostPopup from '../components/supporter/SendBoostPopup.jsx';
import BoostReplies from '../components/supporter/BoostReplies.jsx';
import StudentRevisions from '../components/supporter/StudentRevisions.jsx';
import StudentMockTests from '../components/supporter/StudentMockTests.jsx';
import ExamCountdownCard from '../components/stats/ExamCountdownCard.jsx';
import MonthCalendar from '../components/stats/MonthCalendar.jsx';
import PageTabs from '../components/ui/PageTabs.jsx';
import StudentSyllabus from '../components/supporter/StudentSyllabus.jsx';

const TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'revision', label: 'Revision' },
  { value: 'tests', label: 'Tests' },
  { value: 'syllabus', label: 'Syllabus' },
  { value: 'history', label: 'History' },
];

const WRAPS = 'h-auto! min-h-11 py-2! [&_span]:whitespace-normal!'; // a long name goes onto a second line instead of being cut off

/** Today in India ('YYYY-MM-DD'): the student's "today" (the app is India-only). */
const todayForPace = () => istDateString(Date.now());

export default function StudentOverviewPage() {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const fetchOverview = useCallback((options) => getStudentOverview(studentId, options), [studentId]);
  const fetchHistory = useCallback((options) => getStudentHistory(studentId, options), [studentId]);
  const { data, receivedAt, status, error, refresh } = usePolledData(fetchOverview, { intervalMs: 20000 });
  // Overview stays live (no cache); the slower parts are remembered per student across tabs.
  const weekHistory = useWeekHistory(fetchHistory, `supporter:${studentId}:week`);
  // The student's last 7 full days, for the countdown's pace check (same maths as their own Stats).
  const fetchRecent = useCallback((options) => getStudentHistory(studentId, { ...options, days: 7, before: todayForPace() }), [studentId]);
  const recent = usePolledData(fetchRecent, { intervalMs: 600000, cacheKey: `supporter:${studentId}:recent:${todayForPace()}` }).data;
  const [stopping, setStopping] = useState(false); // asking "Stop following …?"
  const [boostOpen, setBoostOpen] = useState(false);
  // The open tab lives in the URL (?tab=tests), so a refresh or the Back button keeps it.
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = TABS.some((option) => option.value === searchParams.get('tab')) ? searchParams.get('tab') : 'overview';
  const setTab = (value) => setSearchParams(value === 'overview' ? {} : { tab: value }, { replace: true });

  const student = data?.student;
  // Supporters get exam names + dates only; daysLeft is worked out here, like the student's own list.
  const exams = useMemo(() => (student?.exams ?? []).map((exam) => ({ ...exam, daysLeft: daysUntil(exam.date) })), [student?.exams]);
  const pace = useMemo(
    () => (recent ? recentDailyAverage(recent.days, { today: todayForPace(), hasOlderHistory: recent.nextBefore !== null }) : null),
    [recent],
  );
  const week = useMemo(
    () => (weekHistory.data && student ? buildWeekStats(weekHistory.data.days, { today: student.date, goalMinutes: student.dailyGoalMinutes }) : null),
    [weekHistory.data, student],
  );

  async function stopFollowing() {
    await endLink(student.linkId);
    navigate('/supporter', { replace: true });
  }

  return (
    <VStack gap={4}>
      <Link href="/supporter" type="inherit" weight="semibold" className="-my-2 self-start">
        <span className="flex min-h-11 items-center gap-1">
          <Icon name="back" className="h-5 w-5" /> Students
        </span>
      </Link>

      {status !== 'ready' && (
        <Card className="main-tile">
          {status === 'loading' ? (
            <p className="flex min-h-28 items-center justify-center gap-3 text-(--color-text-secondary)">
              <Spinner className="h-5 w-5 text-(--color-icon-accent)" /> Loading…
            </p>
          ) : error?.response?.status === 404 ? (
            <p>This student isn&apos;t available. The link may have ended.</p>
          ) : (
            <VStack gap={3} hAlign="start">
              <p>{getErrorMessage(error)}</p>
              <Button variant="primary" onClick={refresh} label="Try again" />
            </VStack>
          )}
        </Card>
      )}

      {status === 'ready' && (
        <>
          {/* Always on top: who, what they're doing now, today, and the one thing you can DO (a boost). */}
          <StudentHeader name={student.name} />
          <TodayProgressCard student={student} serverTime={data.serverTime} receivedAt={receivedAt} />
          <NotificationStatus on={student.notificationsOn} studentName={student.name} />
          <BoostReplies key={student.studentId} replies={student.boosts?.replies} studentId={student.studentId} studentName={student.name} />
          <Button
            variant="primary"
            width="100%"
            className={WRAPS}
            onClick={() => setBoostOpen(true)}
            data-testid="open-boost"
            icon={<Icon name="bolt" className="h-5 w-5" />}
            label={`Send ${student.name} a boost`}
          />
          <SendBoostPopup
            key={`boost-${student.studentId}`}
            open={boostOpen}
            studentId={student.studentId}
            studentName={student.name}
            boosts={student.boosts}
            onSent={refresh}
            onClose={() => setBoostOpen(false)}
          />

          {/* The rest, split into tabs so the page isn't one endless scroll. Only the open tab is drawn (and polled). */}
          <PageTabs label="Sections" tabs={TABS} value={tab} onChange={setTab} idPrefix="student" />
          {/* plain-tiles: the page has its main tile on top already, so the ones in here are white. */}
          <div id="student-panel" role="tabpanel" aria-labelledby={`student-tab-${tab}`} className="plain-tiles flex flex-col gap-4" data-testid={`panel-${tab}`}>
            {tab === 'overview' && (
              <>
                {pace && <ExamCountdownCard exams={exams} goalMinutes={student.dailyGoalMinutes} pace={pace} today={student.date} forSupporter />}
                {week ? (
                  <WeekCard week={week} goalMinutes={student.dailyGoalMinutes} />
                ) : (
                  weekHistory.status === 'loading' && <TabStatus loadingText="Loading the week…" />
                )}
                <TelegramUpdatesCard linkId={student.linkId} connected={student.telegramConnected} onChange={refresh} />
                <p className="text-sm text-(--color-text-secondary)">
                  <Icon name="info" className="mr-1.5 inline h-4 w-4 align-[-0.15em]" />
                  You only see study time, subjects, goal progress, streak, exams, the calendar, revision topics, mock tests, syllabus and whether notifications are on, read-only.{' '}
                  {student.name} shared their invite code with you, and you can stop following any time.
                </p>
                <Button variant="ghost" width="100%" className={WRAPS} onClick={() => setStopping(true)} label={`Stop following ${student.name}`} />
                {stopping && (
                  <ConfirmPopup
                    title={`Stop following ${student.name}?`}
                    text="You'll need a new invite code to link again."
                    confirmLabel="Stop following"
                    onConfirm={stopFollowing}
                    onClose={() => setStopping(false)}
                  />
                )}
              </>
            )}
            {tab === 'calendar' && (
              <MonthCalendar fetchHistory={fetchHistory} cacheKey={`supporter:${studentId}:month`} goalMinutes={student.dailyGoalMinutes} exams={exams} today={student.date} forSupporter />
            )}
            {tab === 'revision' && <StudentRevisions studentId={student.studentId} studentName={student.name} />}
            {tab === 'tests' && <StudentMockTests studentId={student.studentId} studentName={student.name} />}
            {tab === 'syllabus' && <StudentSyllabus studentId={student.studentId} studentName={student.name} />}
            {tab === 'history' && <HistoryList fetchPage={fetchHistory} emptyText={`${student.name} hasn't recorded any sessions yet.`} />}
          </div>
        </>
      )}
    </VStack>
  );
}
