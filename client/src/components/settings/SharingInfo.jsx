// Plain-language list of exactly what linked supporters can and can't see. (Transparency principle.)
// ⚠️ If a future feature shares something new, it MUST be added here.
import Icon from '../ui/Icon.jsx';

const CAN = [
  'When you are studying: the subject and how long it has been running',
  'When you pause or resume, and your Pomodoro rounds and breaks',
  "Today's total study time, your daily goal and how close you are to it",
  'Your study streak: how many days in a row you studied at least half your goal, and your best streak',
  'Your exams: names and dates, the countdown, and your study pace over the last 7 days',
  'A month calendar of your study days (time, subjects and sessions each day)',
  'This week: hours per day and per subject',
  'Your full study history (days, totals, subjects and sessions), including days before they linked',
  'Your revision planner: your topics and which revisions are done, due or late',
  'Your mock tests: scores, marks per subject, mistake counts, rank and percentile, and the score graph',
  'Your syllabus: every chapter and its status (not done, in progress, done, needs revision), including the chapters you hide',
  'Whether your notifications are on or off, so they know if a boost reaches you when the app is closed (only on or off, not on which device)',
  'A Telegram message when you start, pause, resume or stop studying, at each Pomodoro break, and when you add a mock test from the last 2 days, if they connected Telegram',
];

// Things supporters can DO (not data they see). Boosts: owner's decision 2026-12-10.
const CAN_DO = [
  'Send you boosts: short encouraging messages (at most 10 a day each) that appear on your Home screen and under the bell',
  'When you reply to a boost (❤️ Thanks, 👍 Okay or your own words), that supporter sees your reply in the app and on Telegram',
];

const CANNOT = [
  'Change anything: they have read-only access',
  'See your email, your password or your other settings',
  'See anything after they stop following you',
];

function IconList({ icon, color, items }) {
  return (
    <ul className="grid gap-2 text-sm">
      {items.map((item) => (
        <li key={item} className="flex gap-2">
          <Icon name={icon} className={`mt-0.5 h-4 w-4 shrink-0 ${color}`} />
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function SharingInfo() {
  return (
    <div className="grid gap-3">
      <IconList icon="check" color="text-(--color-icon-accent)" items={CAN} />
      <h3 className="mt-2 font-semibold">They can also:</h3>
      <IconList icon="bolt" color="text-(--color-text-warning)" items={CAN_DO} />
      <h3 className="mt-2 font-semibold">They can&apos;t:</h3>
      <IconList icon="close" color="text-(--color-icon-secondary)" items={CANNOT} />
    </div>
  );
}
