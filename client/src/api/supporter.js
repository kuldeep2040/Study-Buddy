// Supporter API calls. Student data is read-only; the supporter can only send their OWN things (a boost).
import { api } from './client.js';

/** → { students: [...], notices: [...], serverTime } */
export async function getSupporterDashboard({ signal } = {}) {
  const { data } = await api.get('/supporter/students', { signal });
  return data;
}

/** → { student: { studentId, linkId, name, date, todayTotalMinutes, activeSession, telegramConnected }, serverTime } */
export async function getStudentOverview(studentId, { signal } = {}) {
  const { data } = await api.get(`/supporter/students/${studentId}/overview`, { signal });
  return data;
}

/** Same shape as the student's own history. */
export async function getStudentHistory(studentId, { days, before, page, signal } = {}) {
  const { data } = await api.get(`/supporter/students/${studentId}/history`, { params: { days, before, page }, signal });
  return data;
}

/** → { deepLink: 'https://t.me/<bot>?start=…', expiresAt } */
export async function connectTelegram(linkId) {
  const { data } = await api.post(`/supporter/links/${linkId}/telegram`);
  return data;
}

export async function disconnectTelegram(linkId) {
  const { data } = await api.delete(`/supporter/links/${linkId}/telegram`);
  return data;
}

/** Send a boost: { preset: 'keep_going' } or { text: '…' } → { boost: { id, text, createdAt }, remainingToday } */
export async function sendBoost(studentId, body) {
  const { data } = await api.post(`/supporter/students/${studentId}/boosts`, body);
  return data;
}

/** A linked student's revision planner, read-only → { today: { date, due, doneToday, upcomingThisWeek }, topics } */
export async function getStudentRevisions(studentId, { signal } = {}) {
  const { data } = await api.get(`/supporter/students/${studentId}/revisions`, { signal });
  return data;
}

/** A linked student's mock tests (read-only) → [{ id, name, date, examName, score, maxScore, percent, subjects, mistakes, rank, percentile, … }], newest first */
export async function getStudentMockTests(studentId, { signal } = {}) {
  const { data } = await api.get(`/supporter/students/${studentId}/mock-tests`, { signal });
  return data.tests;
}

/** A linked student's syllabus (read-only): same shape as the student's own, hidden chapters marked hidden. */
export async function getStudentSyllabus(studentId, { signal } = {}) {
  const { data } = await api.get(`/supporter/students/${studentId}/syllabus`, { signal });
  return data.syllabus;
}
