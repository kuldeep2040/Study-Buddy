import { api } from './client.js';

/**
 * The student's own history. → { days: [{ date, totalMinutes, subjects, sessions }], range, nextBefore }
 * With `page`: one page of the History list (5 study days) → { days, page, totalPages, totalDays }
 */
export async function getMyHistory({ days, before, page, signal } = {}) {
  const { data } = await api.get('/history', { params: { days, before, page }, signal });
  return data;
}
