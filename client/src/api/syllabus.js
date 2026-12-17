// The student's syllabus tracker. Supporters read it via api/supporter.js (getStudentSyllabus).
import { api } from './client.js';

/** → { syllabuses: [{ key, label }], sections: [{ subject, builtIn, chapters, counts }], totals } */
export async function getSyllabus({ signal } = {}) {
  const { data } = await api.get('/syllabus', { signal });
  return data.syllabus;
}

/** Add the student's own chapter → the fresh syllabus. */
export async function addChapter({ subject, name }) {
  const { data } = await api.post('/syllabus/chapters', { subject, name });
  return data.syllabus;
}

/** { status } / { hidden } (built-in) / { name } (own chapter) → that chapter, updated. */
export async function updateChapter(chapterId, changes) {
  const { data } = await api.patch(`/syllabus/chapters/${chapterId}`, changes);
  return data.chapter;
}

/** Delete the student's own chapter → the fresh syllabus. */
export async function deleteChapter(chapterId) {
  const { data } = await api.delete(`/syllabus/chapters/${chapterId}`);
  return data.syllabus;
}
