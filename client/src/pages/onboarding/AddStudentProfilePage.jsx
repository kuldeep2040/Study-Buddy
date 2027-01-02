// /onboarding/student: a supporter who wants to study too. The server adds the student profile, then the
// same setup as for every new student (exam → subjects + goal → invite). Leaving halfway is fine: the
// menu keeps offering "Add student profile", and what was filled in is still there.
import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Button } from '@astryxdesign/core/Button';
import { VStack } from '@astryxdesign/core/VStack';
import { getErrorMessage } from '../../api/client.js';
import { addStudentProfile } from '../../api/settings.js';
import FullPageStatus from '../../components/FullPageStatus.jsx';
import TitleCard from '../../components/layout/TitleCard.jsx';
import { SWITCH_TIP } from '../../components/layout/ProfileNote.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { profilesOf } from '../../utils/roles.js';
import StudentOnboarding from './StudentOnboarding.jsx';

export default function AddStudentProfilePage() {
  const { user } = useAuth();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [tries, setTries] = useState(0);
  const isDone = profilesOf(user).includes('student');

  useEffect(() => {
    if (isDone) return undefined;
    let ignore = false;
    addStudentProfile()
      .then(() => !ignore && setReady(true))
      // 404 = the website is already new, the server still the old one (a deploy takes a few minutes).
      .catch((err) => !ignore && setError(err.response?.status === 404 ? 'We’re just updating the app. Please try again in a few minutes.' : getErrorMessage(err)));
    return () => {
      ignore = true;
    };
  }, [isDone, tries]);

  // Also the way out at the end: the last step marks the profile as ready.
  if (isDone) return <Navigate to="/" replace state={{ profileNote: 'Your student profile is ready 🎉', tip: SWITCH_TIP }} />;
  if (ready) return <StudentOnboarding />;
  if (!error) return <FullPageStatus message="Getting things ready…" />;
  return (
    <main className="paper flex min-h-dvh items-center justify-center px-4">
      <TitleCard title="Add student profile">
        <VStack gap={4}>
          <p role="alert">{error}</p>
          <div className="flex gap-2">
            <Button
              variant="primary"
              className="flex-1"
              onClick={() => {
                setError('');
                setTries((n) => n + 1);
              }}
              label="Try again"
            />
            <Button href="/supporter" label="Back" />
          </div>
        </VStack>
      </TitleCard>
    </main>
  );
}
