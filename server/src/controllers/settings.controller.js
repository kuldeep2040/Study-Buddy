import { noteSecurity } from '../middleware/requestLog.js';
import * as settingsService from '../services/settings.service.js';

export async function get(req, res) {
  res.json({ settings: await settingsService.getSettings(req.user.id) });
}

export async function update(req, res) {
  res.json({ settings: await settingsService.updateSettings(req.user.id, req.valid.body) });
}

export async function completeOnboarding(req, res) {
  res.json({ user: await settingsService.completeOnboarding(req.user, req.valid.body.profile) });
}

export async function addStudentProfile(req, res) {
  const user = await settingsService.addStudentProfile(req.user);
  if (!req.user.roles.includes('student')) noteSecurity(req, 'profile-added', { profile: 'student' }, 'info');
  res.json({ user });
}
