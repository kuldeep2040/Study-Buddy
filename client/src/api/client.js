// One shared axios instance for every API call in the app.
// Components never import axios directly — they use the functions in src/api/*.js.
import axios from 'axios';
import { clearAllCache, clearCache } from './cache.js';

export const api = axios.create({
  // "/api" → same site as the app. Vite (dev) or Vercel (prod) forwards it to the Express server.
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true, // send our httpOnly login cookie with every request
  timeout: 60000, // Render's free tier can take ~30–50s to wake up, so be patient
});

// After a successful CHANGE, forget the remembered answers it affects (see cache.js), so no screen
// can show old data after an edit. Matched by the start of the URL; anything not listed (a new
// endpoint someone forgets to add here) clears everything, the safe choice.
const CLEARS_AFTER_CHANGE = [
  ['/auth', 'ALL'],
  ['/onboarding', 'ALL'],
  ['/settings', ['settings', 'streak', 'exams', 'syllabus', 'subjects']], // goal → streak bar; exam fields → the exam list (+ which syllabus / built-in subjects)
  ['/subjects', ['subjects', 'syllabus']], // subjects and syllabus sections go hand in hand
  ['/exams', ['exams', 'settings', 'syllabus', 'subjects']], // settings carry the NEXT exam (Home chip); exam names pick the syllabus + built-in subjects
  ['/sessions', ['streak', 'history']],
  ['/topics', ['topics', 'revisions']],
  ['/revisions', ['topics', 'revisions']],
  ['/mock-tests', ['mockTests']],
  ['/syllabus', ['syllabus', 'subjects']], // a chapter under a new subject adds that subject
  ['/links', ['links', 'supporter']],
  ['/supporter', ['supporter']],
  ['/boosts', []], // boosts aren't remembered (they must pop up live)
  ['/push', []],
];

api.interceptors.response.use((response) => {
  const method = response.config.method?.toLowerCase();
  if (method && method !== 'get') {
    const url = response.config.url ?? '';
    const match = CLEARS_AFTER_CHANGE.find(([prefix]) => url === prefix || url.startsWith(`${prefix}/`));
    if (!match || match[1] === 'ALL') clearAllCache();
    else clearCache(...match[1]);
  }
  return response;
});

// Turns any axios error into a plain, human-readable message for the UI.
export function getErrorMessage(error) {
  if (error?.response?.data?.error?.message) return error.response.data.error.message;
  if (error?.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
  if (error?.request && !error?.response) return "Can't reach the server. Check your internet connection.";
  return 'Something went wrong. Please try again.';
}

/**
 * For forms: splits a server error into
 *   - fieldErrors: { fieldName: 'message' } to show under each input
 *   - formError:   one message for the top of the form, ONLY if no field-specific errors exist
 *                  (so the same message isn't shown twice)
 */
export function getFormErrors(error) {
  const fieldErrors = getFieldErrors(error);
  const formError = Object.keys(fieldErrors).length > 0 ? '' : getErrorMessage(error);
  return { fieldErrors, formError };
}

// Server validation errors → { fieldName: 'message' } so forms can show them under each input.
export function getFieldErrors(error) {
  const details = error?.response?.data?.error?.details;
  if (!Array.isArray(details)) return {};
  return Object.fromEntries(details.map((detail) => [detail.field, detail.message]).reverse());
}
