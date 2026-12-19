// Student settings. "Your supporters" is always visible (transparency); everything else is a
// collapsible section with a one-line summary, so the page stays short. Log out is in the top bar.
// Links re-check every 15s, so a newly linked supporter appears here by itself.
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { listMyLinks } from '../api/links.js';
import { getSettings } from '../api/settings.js';
import { getErrorMessage } from '../api/client.js';
import { usePolledData } from '../hooks/usePolledData.js';
import { useSubjects } from '../hooks/useSubjects.js';
import { useTheme } from '../hooks/useTheme.js';
import { useAuth } from '../hooks/useAuth.js';
import { PUSH_SUMMARY, usePushNotifications } from '../hooks/usePushNotifications.js';
import { daysUntil, formatDuration, todayIst } from '../utils/format.js';
import { prettyCode } from '../utils/share.js';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import CollapsibleCard from '../components/ui/CollapsibleCard.jsx';
import LinkNotices from '../components/links/LinkNotices.jsx';
import LinkedSupportersList from '../components/settings/LinkedSupportersList.jsx';
import InviteCodeCard from '../components/settings/InviteCodeCard.jsx';
import DailyGoalSettings from '../components/settings/DailyGoalSettings.jsx';
import ExamList from '../components/settings/ExamList.jsx';
import { useExams } from '../hooks/useExams.js';
import StudyRulesSettings from '../components/settings/StudyRulesSettings.jsx';
import SharingInfo from '../components/settings/SharingInfo.jsx';
import AppearanceSettings from '../components/settings/AppearanceSettings.jsx';
import FocusTimerSettings from '../components/settings/FocusTimerSettings.jsx';
import NotificationSettings from '../components/settings/NotificationSettings.jsx';
import SubjectEditor from '../components/study/SubjectEditor.jsx';
import ChangePasswordForm from '../components/settings/ChangePasswordForm.jsx';

const THEME_LABEL = { auto: 'Auto (follows your device)', light: 'Light', dark: 'Dark' };

// The profile menu's "Invite a supporter" creates a code automatically — once per tap. The browser
// keeps the menu's note (location.state) across a page refresh, so without this a refresh would
// create ANOTHER code (e.g. right after you cancelled one). Remembered for this tab only.
const AUTO_INVITE_KEY = 'studybuddy:autoInviteFor';
function alreadyAutoInvited(locationKey) {
  try {
    return sessionStorage.getItem(AUTO_INVITE_KEY) === locationKey;
  } catch {
    return false;
  }
}
function markAutoInvited(locationKey) {
  try {
    sessionStorage.setItem(AUTO_INVITE_KEY, locationKey);
  } catch {
    /* storage blocked: worst case, a refresh makes a new code */
  }
}

/** "JEE Main · 41 days left · +2 more · 4h a day" (the next exam comes from the settings' headline). */
function examSummary({ examName, examDate, dailyGoalMinutes }, exams) {
  const days = examDate ? daysUntil(examDate) : null;
  const when = days === null ? 'no date' : days > 0 ? `${days === 1 ? '1 day' : `${days} days`} left` : days === 0 ? 'today' : 'date passed';
  const more = exams.filter((exam) => exam.daysLeft >= 0).length - 1;
  return `${examName || 'No exam set'} · ${when}${more > 0 ? ` · +${more} more` : ''} · ${formatDuration(dailyGoalMinutes)} a day`;
}

export default function SettingsPage() {
  // Links every 30 s: a supporter who just used the invite code shows up by itself.
  const links = usePolledData(listMyLinks, { intervalMs: 30000, cacheKey: 'links' });
  const settings = usePolledData(getSettings, { intervalMs: 300000, cacheKey: `settings:${todayIst()}` });
  // After an exam change, reload the settings too: their examName/examDate = the NEXT exam.
  const examsState = useExams({ onChanged: settings.refresh });
  const subjectsState = useSubjects();
  const { preference } = useTheme();
  const { user } = useAuth();
  const push = usePushNotifications();
  const location = useLocation();
  // Came from the profile menu's "Invite a supporter": open that section and scroll to it.
  const openInvite = location.state?.open === 'invite';
  const autoCreateInvite = openInvite && !alreadyAutoInvited(location.key);
  const ready = links.status === 'ready' && settings.status === 'ready';

  useEffect(() => {
    if (openInvite && ready) document.getElementById('invite')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [openInvite, ready, location.key]);

  // Runs after the invite card's own effect (children first), which has already made the code.
  useEffect(() => {
    if (autoCreateInvite && ready) markAutoInvited(location.key);
  }, [autoCreateInvite, ready, location.key]);

  if (links.status === 'loading' || settings.status === 'loading') {
    return (
      <Card className="flex items-center justify-center gap-3 py-10 text-muted">
        <Spinner className="h-5 w-5 text-accent" /> Loading…
      </Card>
    );
  }
  if (links.status === 'error' || settings.status === 'error') {
    return (
      <Card className="space-y-3 text-center">
        <p className="text-ink-soft">{getErrorMessage(links.error || settings.error)}</p>
        <Button
          onClick={() => {
            links.refresh();
            settings.refresh();
          }}
        >
          Try again
        </Button>
      </Card>
    );
  }

  const { supporters, pendingInvite } = links.data;
  const subjects = subjectsState.subjects ?? [];

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold tracking-tight text-ink">Settings</h1>

      <LinkNotices
        role="student"
        notices={links.data.notices}
        onDismissed={(id) => links.setData((d) => ({ ...d, notices: d.notices.filter((n) => n.linkId !== id) }))}
      />
      <LinkedSupportersList supporters={supporters} />

      <CollapsibleCard
        id="invite"
        key={`invite-${location.key}`} // a fresh visit from the menu re-opens it, even if you were already here
        className="scroll-mt-20"
        title="Invite a supporter"
        summary={pendingInvite ? `Code ${prettyCode(pendingInvite.code)} is ready to share` : 'Create a one-time code'}
        defaultOpen={supporters.length === 0 || openInvite}
      >
        <p className="mb-3 text-sm text-muted">
          They sign up as a <strong>supporter</strong> and enter your code. They&apos;re linked right away.
        </p>
        <InviteCodeCard
          pendingInvite={pendingInvite}
          examName={settings.data.examName}
          onInviteChange={(invite) => links.setData((d) => ({ ...d, pendingInvite: invite }))}
          autoCreate={autoCreateInvite}
        />
      </CollapsibleCard>

      <CollapsibleCard title="What your supporters can see" summary="Study time, goal progress, streak, exams, calendar, history, revision topics, mock tests and syllabus · read-only · they can send you boosts">
        <SharingInfo />
      </CollapsibleCard>

      <CollapsibleCard title="Exams & daily goal" summary={examSummary(settings.data, examsState.exams)} defaultOpen={location.state?.open === 'exams'}>
        <ExamList examsState={examsState} />
        <div className="mt-4 border-t border-line pt-4">
          <DailyGoalSettings settings={settings.data} onSaved={settings.setData} />
        </div>
      </CollapsibleCard>

      <CollapsibleCard
        title="Focus timer (Pomodoro)"
        summary={`${settings.data.pomodoro.focusMinutes} / ${settings.data.pomodoro.shortBreakMinutes} / ${settings.data.pomodoro.longBreakMinutes} min · long break every ${settings.data.pomodoro.roundsBeforeLongBreak} rounds · sound ${settings.data.soundEnabled ? 'on' : 'off'}`}
      >
        <FocusTimerSettings settings={settings.data} onSaved={settings.setData} />
      </CollapsibleCard>

      <CollapsibleCard title="Notifications" summary={PUSH_SUMMARY[push.status]}>
        <NotificationSettings push={push} settings={settings.data} onSaved={settings.setData} />
      </CollapsibleCard>

      <CollapsibleCard title="Study rules" summary={`Require a supporter before studying: ${settings.data.requireSupporterBeforeStudy ? 'on' : 'off'}`}>
        <StudyRulesSettings settings={settings.data} onSaved={settings.setData} />
      </CollapsibleCard>

      {/* A DSA-only student has no subject editor: their topics are the DSA patterns (owner, 2026-12-20). */}
      {/* Shown once loaded, so it doesn't flash up for a DSA student and vanish. */}
      {subjectsState.status === 'ready' && !subjectsState.topicsOnly && (
      <CollapsibleCard title="Your subjects" summary={`${subjects.length} · ${subjects.map((s) => s.name).join(', ')}`}>
        <SubjectEditor subjectsState={subjectsState} />
      </CollapsibleCard>
      )}

      <CollapsibleCard title="Appearance" summary={THEME_LABEL[preference]}>
        <AppearanceSettings />
      </CollapsibleCard>

      <CollapsibleCard title="Account" summary={`${user?.email ?? ''} · Change password`}>
        <ChangePasswordForm email={user?.email} />
      </CollapsibleCard>
    </div>
  );
}
