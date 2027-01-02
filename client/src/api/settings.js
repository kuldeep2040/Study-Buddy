// Student settings + onboarding.
import { api } from './client.js';

/** → { examName, examDate, examDaysLeft, dailyGoalMinutes, requireSupporterBeforeStudy } */
export async function getSettings({ signal } = {}) {
  const { data } = await api.get('/settings', { signal });
  return data.settings;
}

/** Send only the fields that changed. → the full updated settings */
export async function updateSettings(changes) {
  const { data } = await api.patch('/settings', changes);
  return data.settings;
}

/** A supporter who studies too: adds the student profile (ready after its setup). Safe to call again. → the user */
export async function addStudentProfile() {
  const { data } = await api.post('/onboarding/student-profile');
  return data.user;
}

/** The setup of this profile ('student' | 'supporter') is finished. → the updated user */
export async function completeOnboarding(profile) {
  const { data } = await api.post('/onboarding/complete', { profile });
  return data.user;
}
