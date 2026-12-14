// Student stats that need the whole history.
import { api } from './client.js';

/** → { current, best, todayCounts, todayMinutes, goalMinutes, qualifyMinutes } */
export async function getStreak({ signal } = {}) {
  const { data } = await api.get('/stats/streak', { signal });
  return data.streak;
}
