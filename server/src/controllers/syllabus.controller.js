// HTTP layer for the syllabus tracker (logic in services/syllabus.service.js).
import * as syllabusService from '../services/syllabus.service.js';

export async function get(req, res) {
  res.json({ syllabus: await syllabusService.getSyllabus(req.user.id) });
}

export async function addChapter(req, res) {
  res.status(201).json({ syllabus: await syllabusService.addCustomChapter(req.user.id, req.valid.body) });
}

// Answers with just that chapter: one tap on a status chip stays small and fast.
export async function updateChapter(req, res) {
  res.json({ chapter: await syllabusService.updateChapter(req.user.id, req.valid.params.chapterId, req.valid.body) });
}

export async function deleteChapter(req, res) {
  res.json({ syllabus: await syllabusService.deleteChapter(req.user.id, req.valid.params.chapterId) });
}

// Supporter: a linked student's syllabus, read-only, hidden chapters included (link already checked).
export async function ofLinkedStudent(req, res) {
  res.json({ syllabus: await syllabusService.getSyllabus(req.linkedStudentId) });
}
