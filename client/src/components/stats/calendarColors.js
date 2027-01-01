// Colours of the month calendar's day boxes, by level (utils/month.js dayLevel):
//   0 nothing · 1 some study · 2 streak day (≥ half the goal) · 3 goal reached
// Shared by the grid and its legend. Steps of ONE colour (the theme's blue at 25% → 50% → full), so they
// read as "more" in light and dark mode.
export const LEVEL_STYLE = [
  'bg-(--color-background-muted) text-(--color-text-secondary)',
  'bg-(--color-icon-accent)/25',
  'bg-(--color-icon-accent)/50',
  'bg-(--color-icon-accent) text-(--color-background-surface)',
];
export const LEVEL_TEXT = ['no study', 'some study', 'streak day', 'goal reached'];
export const LEGEND = LEVEL_STYLE.map((style, level) => ({ style, label: ['None', 'Some', 'Streak day', 'Goal ✓'][level] }));
/** Today: a dark ring with a light gap inside it, so it shows on every one of these colours. */
export const TODAY_RING = 'shadow-[inset_0_0_0_2px_var(--color-text-primary),inset_0_0_0_3.5px_var(--color-background-surface)]';
