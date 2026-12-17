// Supporter's READ-ONLY view of one student. Always on top: live status, today vs goal (+ last
// session) and "Send a boost". The rest is in tabs (owner, 2026-12-14, "make it organised"):
//   Overview (exam countdown, this week, Telegram, Stop following) · Calendar · Revision · Mock tests · History
// If the link ended (e.g. stopped following on another device), the server answers 404 and we show a friendly message.
import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { getStudentHistory, getStudentOverview } from '../api/supporter.js';
import { endLink } from '../api/links.js';
import { getErrorMessage } from '../api/client.js';
import { usePolledData } from '../hooks/usePolledData.js';
import { useWeekHistory } from '../hooks/useWeekHistory.js';
import { buildWeekStats } from '../utils/week.js';
import { recentDailyAverage } from '../utils/examCountdown.js';
import { daysUntil, istDateString } from '../utils/format.js';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import Icon from '../components/ui/Icon.jsx';
import HistoryList from '../components/history/HistoryList.jsx';
import StudentHeader from '../components/supporter/StudentHeader.jsx';
import TodayProgressCard from '../components/supporter/TodayProgressCard.jsx';
import WeekCard from '../components/supporter/WeekCard.jsx';
import TelegramUpdatesCard from '../components/supporter/TelegramUpdatesCard.jsx';
import SendBoostCard from '../components/supporter/SendBoostCard.jsx';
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
  const [removing, setRemoving] = useState(false);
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
    if (!window.confirm(`Stop following ${student.name}? You'll need a new invite code to link again.`)) return;
    setRemoving(true);
    try {
      await endLink(student.linkId);
      navigate('/supporter', { replace: true });
    } catch (err) {
      setRemoving(false);
      window.alert(getErrorMessage(err));
    }
  }

  return (
    <div className="space-y-4">
      <Link to="/supporter" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent">
        <Icon name="back" className="h-4 w-4" /> Students
      </Link>

      {status === 'loading' && (
        <Card className="flex items-center justify-center gap-3 py-10 text-muted">
          <Spinner className="h-5 w-5 text-accent" /> Loading…
        </Card>
      )}

      {status === 'error' && (
        <Card className="space-y-3 text-center">
          {error?.response?.status === 404 ? (
            <p className="text-ink-soft">This student isn&apos;t available. The link may have ended.</p>
          ) : (
            <>
              <p className="text-ink-soft">{getErrorMessage(error)}</p>
              <Button onClick={refresh}>Try again</Button>
            </>
          )}
        </Card>
      )}

      {status === 'ready' && (
        <>
          {/* Always on top: who, what they're doing now, today, and the one thing you can DO (a boost). */}
          <StudentHeader student={student} serverTime={data.serverTime} receivedAt={receivedAt} />
          <TodayProgressCard student={student} serverTime={data.serverTime} receivedAt={receivedAt} />
          <BoostReplies key={student.studentId} replies={student.boosts?.replies} studentId={student.studentId} studentName={student.name} />
          {boostOpen ? (
            <div className="space-y-2">
              <SendBoostCard studentId={student.studentId} studentName={student.name} boosts={student.boosts} onSent={refresh} />
              <Button variant="ghost" className="w-full" onClick={() => setBoostOpen(false)}>
                Close
              </Button>
            </div>
          ) : (
            <Button variant="secondary" className="w-full" onClick={() => setBoostOpen(true)} data-testid="open-boost">
              💪 Send {student.name} a boost
            </Button>
          )}

          {/* The rest, split into tabs so the page isn't one endless scroll. Only the open tab is drawn (and polled). */}
          <PageTabs label="Sections" tabs={TABS} value={tab} onChange={setTab} idPrefix="student" />
          <div id="student-panel" role="tabpanel" aria-labelledby={`student-tab-${tab}`} className="space-y-4" data-testid={`panel-${tab}`}>
            {tab === 'overview' && (
              <>
                {pace && <ExamCountdownCard exams={exams} goalMinutes={student.dailyGoalMinutes} pace={pace} today={student.date} forSupporter />}
                {week ? (
                  <WeekCard week={week} goalMinutes={student.dailyGoalMinutes} />
                ) : (
                  weekHistory.status === 'loading' && (
                    <Card className="flex items-center justify-center gap-3 py-8 text-muted">
                      <Spinner className="h-5 w-5 text-accent" /> Loading the week…
                    </Card>
                  )
                )}
                <TelegramUpdatesCard linkId={student.linkId} connected={student.telegramConnected} onChange={refresh} />
                <p className="flex gap-2 px-1 text-sm text-muted">
                  <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    You only see study time, subjects, goal progress, streak, exams, the calendar, revision topics, mock tests and syllabus, read-only. {student.name} shared their
                    invite code with you, and you can stop following any time.
                  </span>
                </p>
                <div className="text-center">
                  <Button variant="ghost" onClick={stopFollowing} loading={removing}>
                    Stop following {student.name}
                  </Button>
                </div>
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
    </div>
  );
}
