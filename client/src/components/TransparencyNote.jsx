// Footnote telling the student EXACTLY what is shared, and with whom. (Core principle: transparency.)
// `supporters` = active links from GET /api/links (null while loading).
import { Link } from '@astryxdesign/core/Link';
import { Text } from '@astryxdesign/core/Text';
import Icon from './ui/Icon.jsx';

export default function TransparencyNote({ supporters }) {
  let message;
  if (!supporters) {
    message = 'Your supporters get a Telegram message when you start, pause and stop studying.';
  } else if (supporters.length === 0) {
    message = 'Nothing is shared right now: no supporters are linked. Your sessions are still saved for you.';
  } else {
    const names = supporters.map((s) => s.supporterName).join(', ');
    message = (
      <>
        Shared with <strong className="font-semibold text-(--color-text-primary)">{names}</strong>: a Telegram message when you start, pause, resume
        or stop studying and at each Pomodoro break (if they connected Telegram), and your progress, read-only.{' '}
        <Link href="/settings" type="inherit" weight="semibold" hasUnderline>
          What they see
        </Link>
      </>
    );
  }

  return (
    <Text as="p" display="block" type="supporting" color="secondary" textWrap="pretty">
      <Icon name="info" className="mr-1.5 inline h-4 w-4 align-[-0.15em]" />
      {message}
    </Text>
  );
}
