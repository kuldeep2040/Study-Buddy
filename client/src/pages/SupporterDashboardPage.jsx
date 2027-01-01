// Supporter home: messages → linked students (live) → link another student.
// Re-checks every 20s and whenever the tab becomes visible.
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { VStack } from '@astryxdesign/core/VStack';
import { useAuth } from '../hooks/useAuth.js';
import { usePolledData } from '../hooks/usePolledData.js';
import { getSupporterDashboard } from '../api/supporter.js';
import { getErrorMessage } from '../api/client.js';
import FormMessage from '../components/ui/FormMessage.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import LinkNotices from '../components/links/LinkNotices.jsx';
import LinkStudentForm from '../components/supporter/LinkStudentForm.jsx';
import StudentsTile from '../components/supporter/StudentsTile.jsx';

export default function SupporterDashboardPage() {
  const { user } = useAuth();
  const { data, receivedAt, status, error, refresh, setData } = usePolledData(getSupporterDashboard, { intervalMs: 20000 });
  const [linkedMessage, setLinkedMessage] = useState('');

  return (
    <VStack gap={4}>
      <div>
        <Heading level={1}>Hi {user.name.split(' ')[0]} 🤝</Heading>
        <p className="text-(--color-text-secondary)">Cheer on your students and follow their progress.</p>
      </div>

      {status !== 'ready' && (
        <Card className="main-tile">
          {status === 'error' ? (
            <VStack gap={3} hAlign="start">
              <p>{getErrorMessage(error)}</p>
              <Button variant="primary" onClick={refresh} label="Try again" />
            </VStack>
          ) : (
            <p className="flex min-h-28 items-center justify-center gap-3 text-(--color-text-secondary)">
              <Spinner className="h-5 w-5 text-(--color-icon-accent)" /> Loading…
            </p>
          )}
        </Card>
      )}

      {status === 'ready' && (
        <>
          <LinkNotices
            role="supporter"
            notices={data.notices}
            onDismissed={(id) => setData((d) => ({ ...d, notices: d.notices.filter((n) => n.linkId !== id) }))}
          />
          <StudentsTile students={data.students} serverTime={data.serverTime} receivedAt={receivedAt} />
        </>
      )}

      <Card>
        <VStack gap={3}>
          <div>
            <Heading level={2}>{data?.students.length ? 'Link another student' : 'Link a student'}</Heading>
            <p className="text-(--color-text-secondary)">
              Ask them to open <strong className="font-semibold text-(--color-text-primary)">Settings → Invite a supporter</strong> in their app and send you
              the code.
            </p>
          </div>
          <LinkStudentForm
            onSubmitting={() => setLinkedMessage('')}
            onLinked={(result) => {
              setLinkedMessage(`You're now following ${result.student.name} 🎉`);
              refresh();
            }}
          />
          <FormMessage tone="success" text={linkedMessage} />
        </VStack>
      </Card>

      <p className="text-sm text-(--color-text-secondary)">This is a read-only view. You can stop following a student from their page.</p>
    </VStack>
  );
}
