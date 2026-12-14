// HTTP layer for the student's exams (logic in services/exam.service.js).
import * as examService from '../services/exam.service.js';

export async function list(req, res) {
  res.json({ exams: await examService.listExams(req.user.id) });
}

export async function add(req, res) {
  res.status(201).json({ exam: await examService.addExam(req.user.id, req.valid.body) });
}

export async function update(req, res) {
  res.json({ exam: await examService.updateExam(req.user.id, req.valid.params.examId, req.valid.body) });
}

export async function remove(req, res) {
  await examService.deleteExam(req.user.id, req.valid.params.examId);
  res.json({ exams: await examService.listExams(req.user.id) }); // the fresh list, ready to show
}
