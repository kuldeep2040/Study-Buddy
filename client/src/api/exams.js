// The student's exams (several since 2026-12-14). Supporters get names + dates in the overview.
import { api } from './client.js';

/** → [{ id, name, date, daysLeft, createdAt }]: upcoming soonest first, then past (newest first). */
export async function listExams({ signal } = {}) {
  const { data } = await api.get('/exams', { signal });
  return data.exams;
}

/** { name, date } → the new exam */
export async function addExam(exam) {
  const { data } = await api.post('/exams', exam);
  return data.exam;
}

/** { name?, date? } → the updated exam */
export async function updateExam(examId, changes) {
  const { data } = await api.patch(`/exams/${examId}`, changes);
  return data.exam;
}

/** → the fresh list (409 if it's the only upcoming exam) */
export async function deleteExam(examId) {
  const { data } = await api.delete(`/exams/${examId}`);
  return data.exams;
}
