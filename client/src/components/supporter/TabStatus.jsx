// What a tab of the student's page shows before its data is there: a spinner, or that it couldn't load
// (it tries again by itself).
import { Card } from '@astryxdesign/core/Card';
import Spinner from '../ui/Spinner.jsx';

export default function TabStatus({ failed, loadingText, errorText }) {
  return (
    <Card>
      <p className="flex min-h-24 items-center justify-center gap-3 text-center text-(--color-text-secondary)">
        {failed ? (
          errorText
        ) : (
          <>
            <Spinner className="h-5 w-5 text-(--color-icon-accent)" /> {loadingText}
          </>
        )}
      </p>
    </Card>
  );
}
