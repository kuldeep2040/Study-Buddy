// The revision planner (student's own). Supporters read a linked student's plan via api/supporter.js.
import { api } from './client.js';

/**
 * "Revise today" → { date, due: Revision[] (late first), doneToday: Revision[], upcomingThisWeek }
 * Revision = { id, topicId, subject, name, step, totalSteps, dueDate, daysLate, doneOn }
 */
export async function getRevisionsToday({ signal } = {}) {
  const { data } = await api.get('/revisions/today', { signal });
  return data;
}

/** Tick a due revision. → the fresh "Revise today" object */
export async function markRevisionDone(revisionId) {
  const { data } = await api.post(`/revisions/${revisionId}/done`);
  return data;
}

/** Undo a tick made today. → the fresh "Revise today" object */
export async function undoRevision(revisionId) {
  const { data } = await api.post(`/revisions/${revisionId}/undo`);
  return data;
}

/**
 * → { topics: [{ id, subject, name, studiedOn, stepsDone, totalSteps, masteredOn,
 *                next: { id, step, dueDate, daysLate } | null, revisions: [{ step, dueDate, doneOn }] }] }
 */
export async function listTopics({ signal } = {}) {
  const { data } = await api.get('/topics', { signal });
  return data;
}

/** { subject, name, studiedOn?: 'YYYY-MM-DD', sessionId? } → the new topic */
export async function addTopic(body) {
  const { data } = await api.post('/topics', body);
  return data.topic;
}

export async function renameTopic(topicId, name) {
  const { data } = await api.patch(`/topics/${topicId}`, { name });
  return data.topic;
}

export async function deleteTopic(topicId) {
  await api.delete(`/topics/${topicId}`);
}
