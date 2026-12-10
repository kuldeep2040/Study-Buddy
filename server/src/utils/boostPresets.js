// Ready-made boosts a supporter can send with one tap (app or Telegram).
// ⚠️ An IDENTICAL copy lives in server/src/utils/boostPresets.js and client/src/utils/boostPresets.js — keep them in sync.
// The key is what gets sent and stored; the text is what the student sees.

export const BOOST_PRESETS = {
  keep_going: 'Keep going! 💪',
  proud: 'Proud of you 🌟',
  you_got_this: 'You’ve got this! 🚀',
  shabaash: 'Shabaash! Lage raho 🔥',
  take_break: 'Thoda break le lo ☕',
  bas_thoda_aur: 'Bas thoda aur! 📚',
  study_time: 'Chalo, padhai ka time! 📚', // for when they're NOT studying (owner, 2026-12-10)
};

export const BOOST_PRESET_KEYS = Object.keys(BOOST_PRESETS);

export const BOOST_MAX_LENGTH = 120; // characters, for a boost the supporter writes
export const BOOST_DAILY_LIMIT = 10; // per supporter, per student, per IST day
