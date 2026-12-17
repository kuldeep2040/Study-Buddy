// A small in-memory "remember recent answers" store, so switching tabs (Home → Stats → Home)
// doesn't download the same settings, subjects, exams… again and again.
//
// How it stays correct:
//   - Each answer is kept only for a short time (`freshMs`, chosen by each screen: about as long
//     as that screen already waited between checks). After that it's loaded again as before.
//   - Any successful CHANGE (POST / PATCH / DELETE) clears the data it affects (see `client.js`:
//     e.g. editing an exam clears 'exams' and 'settings'), so a screen never shows old data
//     after the student edited something.
//   - Logging in, out or as someone else clears everything (another person on the same phone
//     must never see the previous account's data).
//   - Memory only: a reload / closing the app starts empty. Nothing is written to the device.
//
// Keys look like 'settings:2026-12-15' or 'supporter:<studentId>:week:…'. The part before the
// first ':' is the ROOT; clearing a root clears every key under it.

const entries = new Map(); // key → { data, at }
const generations = new Map(); // root → number, bumped on every clear

const rootOf = (key) => key.split(':')[0];

/** The remembered answer for `key` if it's younger than `freshMs`, else null. */
export function readFresh(key, freshMs) {
  const entry = entries.get(key);
  if (!entry || Date.now() - entry.at >= freshMs) return null;
  return entry;
}

/** Take this BEFORE sending a request, and pass it to writeCache with the answer. */
export function generationOf(key) {
  return generations.get(rootOf(key)) ?? 0;
}

/**
 * Remember an answer. If the data was cleared while the request was on its way (a change was
 * saved meanwhile), the answer may already be out of date, so it isn't remembered.
 */
export function writeCache(key, data, generation) {
  if (generation !== generationOf(key)) return;
  entries.set(key, { data, at: Date.now() });
}

/** Forget everything under these roots, e.g. clearCache('exams', 'settings'). */
export function clearCache(...roots) {
  for (const root of roots) {
    generations.set(root, generationOf(root) + 1);
    for (const key of entries.keys()) if (rootOf(key) === root) entries.delete(key);
  }
}

/** Forget everything (login / logout / another account). */
export function clearAllCache() {
  for (const key of entries.keys()) {
    const root = rootOf(key);
    generations.set(root, generationOf(root) + 1);
  }
  for (const root of generations.keys()) generations.set(root, generations.get(root) + 1);
  entries.clear();
}
