// Shown while a session is running: a ring with the live timer, Pause/Resume/End, and a button
// for full-screen focus mode. Normal mode counts UP the study time; Pomodoro counts DOWN the
// current focus round or break. While paused, the time stands still.
// Nothing here counts seconds itself: every tick recalculates from the session's start and
// pauses (utils/sessionClock.js), so a refresh, a closed tab or a sleeping phone can't break it.
import { useCallback, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useRunningTimer } from '../../hooks/useRunningTimer.js';
import { AUTO_STOP_HOURS, formatDuration, formatTime } from '../../utils/format.js';
import { enterFullscreen } from '../../utils/fullscreen.js';
import ProgressRing from '../ui/ProgressRing.jsx';
import Icon from '../ui/Icon.jsx';
import TimerDigits from './TimerDigits.jsx';
import TimerControls from './TimerControls.jsx';
import FullscreenTimer from './FullscreenTimer.jsx';

const RING_TONE = { break: 'highlight', 'break-over': 'highlight', paused: 'muted' };

export default function RunningSession({ session, clockOffsetMs, busy, soundEnabled, onPause, onResume, onStop, onServerCheck }) {
  const { view, bigText } = useRunningTimer(session, clockOffsetMs, { soundEnabled, onServerCheck });
  const [fullscreen, setFullscreen] = useState(false);
  const closeFullscreen = useCallback(() => setFullscreen(false), []);

  function openFullscreen() {
    enterFullscreen(); // must start inside the tap (browsers only allow full screen from a user action)
    setFullscreen(true);
  }

  async function stop() {
    setFullscreen(false);
    await onStop();
  }

  // "0:52:01" is wider than "24:59": one size smaller keeps it clear of the ring.
  const time = (
    <Text type={bigText.length > 5 ? 'display-2' : 'display-1'} className="tracking-[-0.03em]" color={view.phase === 'paused' ? 'secondary' : 'primary'} hasTabularNumbers role="timer" aria-label={`Timer ${bigText}`}>
      <TimerDigits text={view.phase === 'break-over' ? '0:00' : bigText} />
    </Text>
  );
  const status = (
    <Text type="label" color={view.phase === 'paused' ? 'secondary' : 'accent'} className={view.phase.startsWith('break') ? 'text-(--color-text-warning)!' : ''}>
      {view.isPomodoro ? view.label : view.phase === 'paused' ? `Paused · ${session.subject}` : `Studying ${session.subject}`}
    </Text>
  );

  return (
    <VStack gap={4} data-testid="running-session">
      {view.phase === 'break-over' && (
        <Banner role="alert" status="warning" icon={<Icon name="clock" className="h-5 w-5" />} title={`Break over! Ready for round ${view.nextRoundLabel}?`} />
      )}

      {/* relative = the full-screen button sits in the top-right corner of this block */}
      <div className="relative">
        <IconButton
          className="absolute! top-0 right-0 z-1"
          variant="ghost"
          label="Full-screen timer"
          tooltip="Full screen"
          onClick={openFullscreen}
          icon={<Icon name="expand" className="h-5 w-5" />}
        />
        {/* Pomodoro: the ring fills as the round goes on. Normal timer: no end to fill towards, so it's a full ring. */}
        <VStack hAlign="center">
          <ProgressRing value={view.progress ?? 1} size={224} stroke={12} tone={RING_TONE[view.phase] ?? 'accent'} label={view.label}>
            {/* a long subject name wraps inside the circle, two lines at most */}
            <div className="line-clamp-2 px-8 text-balance">{status}</div>
            {time}
            <Text type="supporting" color="secondary" className="px-8">
              {view.isPomodoro ? (
                <>
                  {session.subject}
                  <br />
                  studied {formatDuration(view.studiedMs / 60000)}
                </>
              ) : (
                `since ${formatTime(session.startTime)}`
              )}
            </Text>
          </ProgressRing>
        </VStack>
      </div>

      <TimerControls view={view} busy={busy} onPause={onPause} onResume={onResume} onStop={stop} />
      <Text as="p" display="block" type="supporting" color="secondary" textWrap="pretty">
        {view.phase === 'paused'
          ? 'Paused time doesn’t count. A pause over 1 hour ends the session.'
          : `Forgot to stop? Sessions stop automatically after ${AUTO_STOP_HOURS} hours of study.`}
      </Text>

      {fullscreen && (
        <FullscreenTimer
          session={session}
          view={view}
          bigText={bigText}
          busy={busy}
          onPause={onPause}
          onResume={onResume}
          onStop={stop}
          onExit={closeFullscreen}
        />
      )}
    </VStack>
  );
}
