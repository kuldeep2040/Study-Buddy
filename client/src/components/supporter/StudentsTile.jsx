// The main tile of the supporter's first page: every linked student with their
// live status and today vs goal. Tapping one opens the read-only page about them.
import { Link } from 'react-router-dom';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Card } from '@astryxdesign/core/Card';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { VStack } from '@astryxdesign/core/VStack';
import { useLiveStudentStats } from '../../hooks/useLiveStudentStats.js';
import { formatDuration } from '../../utils/format.js';
import Icon from '../ui/Icon.jsx';
import LiveStatusText from './LiveStatusText.jsx';

function StudentRow({ student, serverTime, receivedAt }) {
  const { view, totalMinutes } = useLiveStudentStats(student, serverTime, receivedAt);
  const goal = student.dailyGoalMinutes;

  return (
    <li>
      <Link
        to={`/supporter/students/${student.studentId}`}
        className="grid gap-3 p-4 hover:bg-(--color-text-primary)/5 focus-visible:rounded-(--radius-container) focus-visible:-outline-offset-2"
        data-testid="student-row"
      >
        <div className="flex items-center gap-3">
          <Avatar name={student.name} size={48} tooltip={false} aria-hidden="true" />
          <div className="grid min-w-0 flex-1 gap-0.5">
            <p className="text-base leading-6 font-semibold wrap-break-word">{student.name}</p>
            <LiveStatusText subject={student.activeSession?.subject} view={view} />
          </div>
          <Icon name="chevron" className="h-5 w-5 shrink-0 text-(--color-text-secondary)" />
        </div>

        <div className="grid gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-(--color-text-secondary)">
            <span>
              Today <strong className="font-semibold text-(--color-text-primary) tabular-nums">{formatDuration(totalMinutes)}</strong>
              {goal > 0 && <> of {formatDuration(goal)}</>}
            </span>
            <span className="flex items-center gap-1.5 text-sm">
              {student.telegramConnected && <Icon name="send" className="h-4 w-4" />}
              {student.telegramConnected ? 'Telegram on' : 'Telegram off'}
            </span>
          </div>
          {typeof student.notificationsOn === 'boolean' && (
            <p className={`flex items-center gap-1.5 text-sm font-semibold ${student.notificationsOn ? '' : 'text-(--color-text-warning)'}`} data-testid="row-notifications">
              <Icon name={student.notificationsOn ? 'bell' : 'bellOff'} className="h-4 w-4" /> Notifications {student.notificationsOn ? 'on' : 'off'}
            </p>
          )}
          {goal > 0 && (
            <div aria-hidden="true">
              <ProgressBar label="Daily goal" isLabelHidden value={Math.min(totalMinutes, goal)} max={goal} />
            </div>
          )}
        </div>
      </Link>
    </li>
  );
}

export default function StudentsTile({ students, serverTime, receivedAt }) {
  const empty = students.length === 0;
  return (
    <section aria-label="My students">
      <Card className="main-tile overflow-clip" padding={empty ? 4 : 0} data-testid="my-students">
        {empty ? (
          <VStack gap={1}>
            <p className="text-base font-semibold">No students linked yet</p>
            <p className="text-(--color-text-secondary)">Enter a student&apos;s invite code below to start following them.</p>
          </VStack>
        ) : (
          <ul className="divide-y divide-(--color-text-primary)/15">
            {students.map((student) => (
              <StudentRow key={student.linkId} student={student} serverTime={serverTime} receivedAt={receivedAt} />
            ))}
          </ul>
        )}
      </Card>
    </section>
  );
}
