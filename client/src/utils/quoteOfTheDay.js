// Picks "today's" quote. No server and no randomness: the pick depends only on the date in
// India, so every device shows the same quote all day and it changes at midnight IST.
import { ENGLISH_QUOTES, HINDI_QUOTES } from '../content/quotes.js';
import { todayIst } from './format.js';

/** Whole days since 1970-01-01 for an IST date string 'YYYY-MM-DD'. */
function dayNumber(istDate) {
  return Math.floor(Date.parse(`${istDate}T00:00:00Z`) / 86400000);
}

/**
 * → { text, author, lang: 'en' | 'hi' }
 * Even days show an English quote, odd days a Hindi one. Each list is walked in order
 * (day/2), so a quote only repeats after the whole list has been shown.
 */
export function quoteOfTheDay(istDate = todayIst()) {
  const day = dayNumber(istDate);
  const lang = day % 2 === 0 ? 'en' : 'hi';
  const list = lang === 'en' ? ENGLISH_QUOTES : HINDI_QUOTES;
  const quote = list[Math.floor(day / 2) % list.length];
  return { ...quote, lang };
}
