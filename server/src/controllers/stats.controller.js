import { getStreak } from '../services/stats.service.js';

// Student: my own streak
export async function streak(req, res) {
  res.json({ streak: await getStreak(req.user), serverTime: new Date().toISOString() });
}
