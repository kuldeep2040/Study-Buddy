// "Today's sessions": one row per session with its subject colour, time range and duration.
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { formatDuration, formatTime } from '../../utils/format.js';
import { sessionMinutes } from '../../hooks/useTodayTotal.js';
import { subjectColor } from '../../utils/subjectColors.js';
import { sessionClock } from '../../utils/sessionClock.js';
import Icon from '../ui/Icon.jsx';

const BADGES = {
  running: { label: 'In progress', className: 'text-(--color-text-success)' },
  paused: { label: 'Paused', className: 'text-(--color-text-secondary)' },
  break: { label: 'On a break', className: 'text-(--color-text-warning)' },
  'auto-stopped': { label: 'Auto-stopped', className: 'text-(--color-text-warning)' },
};

/** Which badge (if any) a session gets right now. */
function badgeFor(session, now) {
  if (session.status === 'auto-stopped') return BADGES['auto-stopped'];
  if (session.status !== 'active') return null;
  const { openPause, pendingBreakAtMs } = sessionClock(session, now);
  if (openPause?.reason === 'break' || pendingBreakAtMs) return BADGES.break;
  return openPause ? BADGES.paused : BADGES.running;
}

export default function TodayCard({ sessions, now }) {
  return (
    <VStack as="section" gap={2} aria-label="Today's sessions">
      <HStack justify="between" vAlign="end">
        <Heading level={2}>Today&apos;s sessions</Heading>
        {sessions.length > 0 && (
          <Text type="supporting" color="secondary">
            {sessions.length} {sessions.length === 1 ? 'session' : 'sessions'}
          </Text>
        )}
      </HStack>

      {sessions.length === 0 ? (
        <Text as="p" display="block" color="secondary" textWrap="pretty">
          No sessions yet today. Pick a subject and press Start. You&apos;ve got this! 💪
        </Text>
      ) : (
        <List hasDividers edge="flush">
          {sessions.map((session) => {
            const badge = badgeFor(session, now);
            return (
              <ListItem
                key={session.id}
                startContent={<span className="h-3 w-3 rounded-full" style={{ backgroundColor: subjectColor(session.subject) }} aria-hidden="true" />}
                label={<Text weight="semibold">{session.subject}</Text>}
                description={
                  <span className="flex flex-wrap items-center gap-x-3 text-sm text-(--color-text-secondary)">
                    <span>
                      {formatTime(session.startTime)}
                      {session.endTime ? ` – ${formatTime(session.endTime)}` : ''}
                    </span>
                    {session.mode === 'pomodoro' && (
                      <span className="inline-flex items-center gap-1">
                        <Icon name="clock" className="h-4 w-4" /> Pomodoro
                      </span>
                    )}
                    {badge && <span className={`font-semibold ${badge.className}`}>{badge.label}</span>}
                  </span>
                }
                endContent={
                  <Text weight="semibold" hasTabularNumbers>
                    {formatDuration(sessionMinutes(session, now))}
                  </Text>
                }
              />
            );
          })}
        </List>
      )}
    </VStack>
  );
}
