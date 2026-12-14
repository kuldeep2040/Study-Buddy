// The student's mock tests. Supporters read them via api/supporter.js (getStudentMockTests).
import { api } from './client.js';

/** → [{ id, name, date, examId, examName, score, maxScore, percent, subjects, mistakes, rank, percentile, createdAt }], newest first */
export async function listMockTests({ signal } = {}) {
  const { data } = await api.get('/mock-tests', { signal });
  return data.tests;
}

/** → the new test (the server adds up subject marks into the total) */
export async function addMockTest(test) {
  const { data } = await api.post('/mock-tests', test);
  return data.test;
}

/** → the updated test */
export async function updateMockTest(testId, changes) {
  const { data } = await api.patch(`/mock-tests/${testId}`, changes);
  return data.test;
}

/** → the fresh list */
export async function deleteMockTest(testId) {
  const { data } = await api.delete(`/mock-tests/${testId}`);
  return data.tests;
}
