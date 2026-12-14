// Picks the quote for "right now": a new one every morning, afternoon, evening and night (India time).
// No server and no randomness: the pick depends only on the IST clock, so every device shows the
// same quote at the same time.
import { ENGLISH_QUOTES, HINDI_QUOTES } from '../content/quotes.js';

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// A "quote day" starts at 5 AM IST, so the night quote (9 PM → 5 AM) stays the same across midnight.
const QUOTE_DAY_STARTS_AT_HOUR = 5;

/** Remainder that is never negative (JS's % keeps the sign: -1 % 2 === -1). */
const mod = (n, m) => ((n % m) + m) % m;

/** The four parts of a day, in order. `from` = the IST hour each one starts at. */
export const QUOTE_SLOTS = [
  { key: 'morning', label: 'Morning quote', from: 5 },
  { key: 'afternoon', label: 'Afternoon quote', from: 12 },
  { key: 'evening', label: 'Evening quote', from: 17 },
  { key: 'night', label: 'Night quote', from: 21 },
];

/** Index into QUOTE_SLOTS for an IST hour (0–23). Hours before 5 AM belong to last night. */
export function slotIndexForHour(istHour) {
  for (let i = QUOTE_SLOTS.length - 1; i >= 0; i--) {
    if (istHour >= QUOTE_SLOTS[i].from) return i;
  }
  return QUOTE_SLOTS.length - 1; // 0:00–4:59 → night
}

/**
 * → { text, author, lang: 'en' | 'hi', slot: { key, label } }
 * Within a day the slots alternate English / Hindi (2 of each), and which language comes first
 * flips every day. Each list is walked in order (2 per day), so a quote only repeats after the
 * whole list has been shown.
 */
export function currentQuote(nowMs = Date.now()) {
  const istMs = nowMs + IST_OFFSET_MS;
  const day = Math.floor((istMs - QUOTE_DAY_STARTS_AT_HOUR * HOUR_MS) / DAY_MS);
  const slotIndex = slotIndexForHour(new Date(istMs).getUTCHours());

  const lang = mod(day + slotIndex, 2) === 0 ? 'en' : 'hi';
  const list = lang === 'en' ? ENGLISH_QUOTES : HINDI_QUOTES;
  // Each language gets slots 0/2 or 1/3 today → its 1st or 2nd quote of the day.
  const quote = list[mod(day * 2 + Math.floor(slotIndex / 2), list.length)];
  const { key, label } = QUOTE_SLOTS[slotIndex];
  return { ...quote, lang, slot: { key, label } };
}
