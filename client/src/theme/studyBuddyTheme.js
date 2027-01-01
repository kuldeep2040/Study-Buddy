// THE design theme for every Astryx component: colours, fonts, spacing, corners, shadows.
// Look (owner, 2026-12-31): Hallmark's "Dose" (bold rounded letters, soft moulded buttons, a coloured main
// tile) on "Cobalt"'s colours (cool grey page, white cards, one blue).
// The sky blue of the main tile is in src/index.css (--sb-tile). The page colour is in there too: change both.
//
// This file is the SOURCE. After every edit, rebuild the two files the app really loads
// (study-buddy.css + study-buddy.js, never edit those by hand):
//   cd client && npm run theme
//
// A value written as [light, dark] switches by itself with the light/dark mode.
import { defineTheme } from '@astryxdesign/core/theme';

const BLUE = ['#0062d6', '#2a72dc']; // button fill
const BLUE_TEXT = ['#0053c7', '#74b2ff']; // blue words and icons: darker / lighter, so they stay readable
const RING = 'inset 0 0 0 1px var(--color-border-emphasized)';

// A moulded button: a thin solid edge below that disappears when pressed, while the button moves down
// by the same amount. So the bottom never moves and nothing around it shifts.
const moulded = (edge, ring = '') => ({
  boxShadow: `${ring}0 2px 0 0 ${edge}`,
  ':active': { boxShadow: `${ring}0 0 0 0 ${edge}` },
});
const plainButton = {
  backgroundColor: 'var(--color-background-popover)',
  ...moulded('var(--color-border-emphasized)', `${RING}, `),
};

export const studyBuddyTheme = defineTheme({
  name: 'study-buddy',

  typography: {
    scale: { base: 16, ratio: 1.2 },
    // Hindi quotes: these fonts have no Devanagari letters, so the phone's own font draws those.
    body: { family: 'Instrument Sans', fallbacks: 'system-ui, -apple-system, sans-serif' },
    heading: { family: 'Schibsted Grotesk', fallbacks: 'system-ui, -apple-system, sans-serif' },
  },

  tokens: {
    // ---- page, cards and text ----
    '--color-background-body': ['#f2f5f8', '#0d1218'],
    '--color-background-surface': ['#ffffff', '#161d26'],
    '--color-background-card': ['#ffffff', '#161d26'],
    '--color-background-popover': ['#ffffff', '#1e2731'],
    '--color-background-muted': ['#eaeff4', '#1e2731'],
    '--color-neutral': ['#eaeff4', '#1e2731'],
    '--color-track': ['#e1e8ee', '#28323e'],
    '--color-skeleton': ['#e1e8ee', '#28323e'],
    '--color-text-primary': ['#111a26', '#eaf0f5'],
    '--color-text-secondary': ['#576372', '#9eacba'],
    '--color-icon-primary': ['#111a26', '#eaf0f5'],
    '--color-icon-secondary': ['#576372', '#9eacba'],
    '--color-border': ['#dde4ea', '#27313d'],
    '--color-border-emphasized': ['#c8d2dc', '#394756'],
    '--color-border-control': ['#7e8a98', '#74828f'],

    // ---- the one accent ----
    '--color-accent': BLUE,
    '--color-on-accent': ['#ffffff', '#ffffff'],
    '--color-accent-muted': ['#e2eeff', '#17294a'],
    '--color-text-accent': BLUE_TEXT,
    '--color-icon-accent': BLUE_TEXT,

    // ---- states. Good news is blue too (the owner wants no extra green). ----
    '--color-success': BLUE_TEXT,
    '--color-on-success': ['#ffffff', '#0d1218'],
    '--color-success-muted': ['#dfecff', '#15253f'],
    '--color-on-success-muted': ['#0a3f94', '#a9cfff'],
    '--color-text-success': BLUE_TEXT,
    '--color-warning': ['#e08a00', '#f5bd62'], // the ring and bar during a break
    '--color-warning-muted': ['#fdeccb', '#362a14'],
    '--color-on-warning-muted': ['#7a4200', '#f5bd62'],
    '--color-text-warning': ['#7a4200', '#f5bd62'],
    '--color-error': ['#b3102a', '#fb8083'],
    '--color-on-error': ['#ffffff', '#0d1218'],
    '--color-error-muted': ['#ffe5e4', '#3e1e22'],
    '--color-on-error-muted': ['#b3102a', '#fb8083'],
    '--color-text-error': ['#b3102a', '#fb8083'],
    '--color-info-muted': ['#eaeff4', '#1e2731'],
    '--color-on-info-muted': ['#111a26', '#eaf0f5'],

    // ---- spacing: 4 · 8 · 12 · 16 · 24 · 40 are steps 1 · 2 · 3 · 4 · 6 · 10 ----
    '--spacing-1': '4px',
    '--spacing-2': '8px',
    '--spacing-3': '12px',
    '--spacing-4': '16px',
    '--spacing-6': '24px',
    '--spacing-10': '40px',

    // ---- control heights: nothing you tap is under 44px ----
    '--size-element-sm': '44px',
    '--size-element-md': '44px',
    '--size-element-lg': '56px',

    // ---- corners ----
    '--radius-inner': '8px',
    '--radius-element': '10px',
    '--radius-container': '14px',
    '--radius-page': '20px',

    // ---- shadows: soft in light mode; in dark mode height is a thin line instead ----
    '--shadow-low': '0 0 0 1px var(--color-border)',
    '--shadow-med': '0 0 0 1px light-dark(rgb(17 26 38 / 0.07), #27313d), 0 18px 36px -24px light-dark(rgb(30 50 80 / 0.35), transparent)',
    '--shadow-high': '0 0 0 1px light-dark(rgb(17 26 38 / 0.07), #394756), 0 24px 48px -16px light-dark(rgb(17 26 38 / 0.35), rgb(0 0 0 / 0.6))',

    // ---- text sizes (owner, 2027-01-01: smaller). 1rem = 16px ----
    // page title 24 · section title 18 · card title 16 · large 17 · normal 15 · small 13
    '--text-heading-1-size': '1.5rem',
    '--text-heading-1-leading': '1.3',
    '--text-heading-2-size': '1.125rem',
    '--text-heading-2-leading': '1.35',
    '--text-heading-3-size': '1rem',
    '--text-heading-3-leading': '1.5',
    '--text-large-size': '1.0625rem',
    '--text-large-leading': '1.45',
    '--text-body-size': '0.9375rem', // Astryx keeps text boxes at 16px on iPhones, or the page would zoom in
    '--text-label-size': '0.9375rem',

    // ---- big numbers: the running timer and today's total ----
    '--text-display-1-size': '2.75rem',
    '--text-display-1-weight': '700',
    '--text-display-1-leading': '1.1',
    '--text-display-2-size': '2.125rem',
    '--text-display-2-weight': '700',
    '--text-display-2-leading': '1.05',

    '--focus-outline-color': 'var(--color-text-accent)',
  },

  components: {
    button: {
      base: { fontWeight: 600, paddingInline: '16px', ':active': { transform: 'translateY(2px)' } },
      'variant:primary': moulded('light-dark(#0045a0, #1a52a8)', 'inset 0 1px 0 rgb(255 255 255 / 0.25), '),
      'variant:secondary': plainButton,
      // End / delete: a plain button with red words, so the blue one stays the only filled button.
      'variant:destructive': { ...plainButton, color: 'var(--color-text-error)' },
      // The red button of a "Delete …?" popup (ui/ConfirmPopup.jsx): the only filled button there.
      'variant:delete': { backgroundColor: '#b3102a', color: '#ffffff', ...moulded('#7f0a1d', 'inset 0 1px 0 rgb(255 255 255 / 0.2), ') },
      'variant:ghost': { color: 'var(--color-text-secondary)', ':active': { transform: 'none' } },
      // Our own two variants, for the row of subjects to pick from.
      'variant:chip': {
        borderRadius: 'var(--radius-full)',
        backgroundColor: 'var(--color-background-popover)',
        boxShadow: 'inset 0 0 0 1px var(--color-border)',
        ':active': { transform: 'none' },
      },
      'variant:chip-on': {
        borderRadius: 'var(--radius-full)',
        backgroundColor: 'var(--color-text-primary)',
        color: 'var(--color-background-surface)',
        ':active': { transform: 'none' },
      },
      'size:sm': { fontSize: '0.875rem', paddingInline: '12px' }, // tight rows; still 44px tall
      'size:lg': { fontSize: '1rem' },
    },
    card: {
      base: { borderWidth: '0', boxShadow: 'var(--shadow-med)' },
    },
    // A card to choose (signup: student / supporter): flat with a thin line; a blue ring when chosen.
    'selectable-card': {
      base: { boxShadow: 'inset 0 0 0 1px var(--color-border-emphasized)' },
      'selected:true': { boxShadow: 'inset 0 0 0 2px var(--color-icon-accent)', backgroundColor: 'var(--color-accent-muted)' },
    },
    'progress-bar-track': { base: { height: '8px', backgroundColor: 'var(--color-track)' } },
    'progress-bar-fill': { base: { backgroundColor: 'var(--color-icon-accent)' } }, // brighter than a button in dark mode
    'banner-title': { base: { fontWeight: 500 } },
    'segmented-control': { base: { height: '50px', backgroundColor: 'var(--color-track)' } }, // 50 = options of 44 + the rim
    'segmented-control-item': {
      base: { height: '44px', fontWeight: 600, fontSize: '0.875rem', paddingInline: '8px' },
      selected: { backgroundColor: 'var(--color-background-popover)' },
    },
    // The supporter's six tabs fit side by side on a normal phone and share the room left over; on a
    // narrower one they keep their size and the row scrolls.
    tab: { base: { flex: '1 0 auto', paddingInline: '5px', fontSize: '0.875rem' } },
    'tab-scroll-button': { base: { display: 'none' } }, // you swipe the row; the round arrows covered the names
    'avatar-fallback': { base: { backgroundColor: 'var(--color-accent)', color: 'var(--color-on-accent)', fontWeight: 600 } },
    dialog: { base: { borderRadius: 'var(--radius-page)' } },
  },
});
