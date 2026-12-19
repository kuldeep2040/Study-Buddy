// Subject API calls. Each one returns the FULL updated list:
//   { subjects: [{ id, name, builtIn, from, unit, chapters }], syllabuses: [{ key, label }] }
// builtIn = comes from an exam (JEE / NEET subjects, DSA patterns): locked. chapters = the
// student's own chapters in it (asked about before a delete).
import { api } from './client.js';

export async function listSubjects() {
  const { data } = await api.get('/subjects');
  return data;
}

export async function addSubject(name) {
  const { data } = await api.post('/subjects', { name });
  return data;
}

export async function renameSubject(subjectId, name) {
  const { data } = await api.patch(`/subjects/${subjectId}`, { name });
  return data;
}

export async function deleteSubject(subjectId) {
  const { data } = await api.delete(`/subjects/${subjectId}`);
  return data;
}

/** The student's own order of ALL their subjects (built-in ones too): names, first to last. */
export async function saveSubjectOrder(names) {
  const { data } = await api.put('/subjects/order', { order: names });
  return data;
}
