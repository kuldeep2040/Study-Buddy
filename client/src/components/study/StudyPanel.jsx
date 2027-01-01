// The study area on the home screen. Three states:
//   running → live timer + Pause/Resume/End + full screen (see RunningSession), then today's goal
//   locked  → today's goal + "Link a supporter": they turned on "require a supporter" and none is
//             linked yet (no Start button)
//   idle    → today's goal + subject chips + the big "Start Studying" button + Normal/Pomodoro switch
//             (the chosen mode is remembered on this device)
// After Stop, a popup (SessionSummaryDialog) shows the session, today's total and % of the daily goal.
import { useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Link } from '@astryxdesign/core/Link';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { getErrorMessage } from '../../api/client.js';
import SubjectPicker from './SubjectPicker.jsx';
import RunningSession from './RunningSession.jsx';
import SessionSummaryDialog from './SessionSummaryDialog.jsx';
import { askNotificationPermission, unlockSound } from '../../utils/alerts.js';
import Icon from '../ui/Icon.jsx';

const LAST_SUBJECT_KEY = 'studybuddy:lastSubject';
const LAST_MODE_KEY = 'studybuddy:lastMode';
const MODES = [
  { value: 'normal', label: 'Normal timer' },
  { value: 'pomodoro', label: 'Pomodoro' },
];

// localStorage can throw (private mode, blocked storage) — it's only a convenience, so ignore errors.
function readSaved(key) {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}
function save(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

/**
 * `goal` = today's goal (GoalCard): on top before you start, under the timer while it runs.
 * `settings` = the student's settings (Pomodoro lengths + sound), or null while loading.
 * `summary` = the result of the last Stop (null = popup closed); kept by HomePage, so the 11 PM day
 * summary can wait until this popup is closed.
 */
export default function StudyPanel({ goal, study, subjects, topicsOnly = false, settings, locked, onEditSubjects, summary, onSummary }) {
  const [chosen, setChosen] = useState(() => readSaved(LAST_SUBJECT_KEY));
  const [mode, setMode] = useState(() => (readSaved(LAST_MODE_KEY) === 'pomodoro' ? 'pomodoro' : 'normal'));
  const pomodoro = settings?.pomodoro;
  const [error, setError] = useState('');

  // If the remembered subject was renamed/deleted, fall back to the first subject.
  const selectedSubject = subjects.some((s) => s.name === chosen) ? chosen : (subjects[0]?.name ?? '');

  async function handleStart() {
    setError('');
    onSummary(null);
    // Taps are the only moment browsers allow us to enable sound / ask about notifications.
    unlockSound();
    if (mode === 'pomodoro') askNotificationPermission();
    try {
      await study.start(selectedSubject, mode);
      save(LAST_SUBJECT_KEY, selectedSubject);
      save(LAST_MODE_KEY, mode);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  // Pause / Resume / "Start next round": errors (e.g. auto-stopped meanwhile) show above the timer.
  const run = (action) => async () => {
    setError('');
    try {
      await action();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  async function handleStop() {
    setError('');
    try {
      onSummary(await study.stop()); // { session, todayTotalMinutes, dailyGoalMinutes }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  let body;
  if (study.activeSession) {
    body = (
      <RunningSession
        session={study.activeSession}
        clockOffsetMs={study.clockOffsetMs}
        busy={study.busy}
        soundEnabled={settings?.soundEnabled ?? true}
        onPause={run(study.pause)}
        onResume={run(study.resume)}
        onStop={handleStop}
        onServerCheck={study.refresh}
      />
    );
  } else if (locked) {
    body = (
      <VStack gap={3} hAlign="start" data-testid="study-locked">
        <VStack gap={1}>
          <Text type="large" as="p" display="block">
            <Icon name="lock" className="mr-1.5 inline h-5 w-5 align-[-0.15em]" />
            Link a supporter to start studying
          </Text>
          <Text as="p" display="block" color="secondary" textWrap="pretty">
            You turned on <strong>&ldquo;Require a supporter before studying&rdquo;</strong>. Invite someone, or turn it off
            in Settings.
          </Text>
        </VStack>
        <Button variant="primary" href="/settings" label="Go to Settings" />
      </VStack>
    );
  } else {
    body = (
      <VStack gap={4}>
        {/* "Edit", pinned at the right end of the chip row, opens a popup to reorder / change the list. */}
        <SubjectPicker
          subjects={subjects}
          value={selectedSubject}
          onChange={setChosen}
          label={topicsOnly ? 'Topic' : 'Subject'}
          disabled={study.busy}
          end={
            onEditSubjects && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onEditSubjects}
                isDisabled={study.busy}
                data-testid="edit-subjects"
                label={topicsOnly ? 'Edit topics' : 'Edit subjects'}
                icon={<Icon name="settings" className="h-4 w-4" />}
              >
                Edit
              </Button>
            )
          }
        />

        <Button
          variant="primary"
          size="lg"
          width="100%"
          onClick={handleStart}
          isDisabled={!selectedSubject}
          isLoading={study.busy}
          label="Start Studying"
          icon={
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
              <path d="M8 5.5v13l11-6.5-11-6.5Z" />
            </svg>
          }
        />

        <VStack gap={2}>
          <SegmentedControl label="Timer mode" layout="fill" value={mode} onChange={setMode}>
            {MODES.map((option) => (
              <SegmentedControlItem key={option.value} value={option.value} label={option.label} />
            ))}
          </SegmentedControl>
          {mode === 'pomodoro' && pomodoro && (
            <Text as="p" display="block" type="supporting" color="secondary" textWrap="pretty">
              {pomodoro.focusMinutes} min focus · {pomodoro.shortBreakMinutes} min break · long break every {pomodoro.roundsBeforeLongBreak} rounds ·{' '}
              <Link href="/settings" type="inherit" weight="semibold" hasUnderline>
                change
              </Link>
            </Text>
          )}
        </VStack>
      </VStack>
    );
  }

  return (
    <VStack gap={6}>
      {summary && !study.activeSession && <SessionSummaryDialog summary={summary} onClose={() => onSummary(null)} />}
      {/* Auto-stopped while the app was closed or in the background: say why the timer is gone. */}
      {!summary && study.endedElsewhere && !study.activeSession && (
        <SessionSummaryDialog summary={study.endedElsewhere} onClose={study.clearEndedElsewhere} />
      )}
      {error && <Banner role="alert" status="error" title={error} />}
      {study.activeSession ? (
        <>
          {body}
          {goal}
        </>
      ) : (
        <>
          {goal}
          {body}
        </>
      )}
    </VStack>
  );
}
