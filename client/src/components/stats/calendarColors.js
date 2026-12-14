// Colours of the month calendar's day boxes, by level (utils/month.js dayLevel):
//   0 nothing · 1 some study · 2 streak day (≥ half the goal) · 3 goal reached
// Shared by the grid and its legend. Steps of ONE colour (the accent teal at 20% → 50% → full), so they
// read as "more" in both themes; text-surface on the full one is white in light mode, dark in dark mode
// (the dark theme's accent is a bright teal).
export const LEVEL_STYLE = ['bg-surface-2 text-muted', 'bg-accent/20 text-ink', 'bg-accent/50 text-ink', 'bg-accent text-surface'];
export const LEVEL_TEXT = ['no study', 'some study', 'streak day', 'goal reached'];
export const LEGEND = LEVEL_STYLE.map((style, level) => ({ style, label: ['None', 'Some', 'Streak day', 'Goal ✓'][level] }));
