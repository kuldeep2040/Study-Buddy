// HTTP layer for mock tests (logic in services/mockTest.service.js).
import * as mockTestService from '../services/mockTest.service.js';

export async function list(req, res) {
  res.json({ tests: await mockTestService.listMockTests(req.user.id) });
}

export async function add(req, res) {
  const student = { id: req.user.id, name: req.user.name }; // the name is for the supporters' Telegram message
  res.status(201).json({ test: await mockTestService.addMockTest(student, req.valid.body) });
}

export async function update(req, res) {
  res.json({ test: await mockTestService.updateMockTest(req.user.id, req.valid.params.testId, req.valid.body) });
}

export async function remove(req, res) {
  await mockTestService.deleteMockTest(req.user.id, req.valid.params.testId);
  res.json({ tests: await mockTestService.listMockTests(req.user.id) }); // the fresh list, ready to show
}

// Supporter: a linked student's tests, read-only (requireLinkedStudent already checked the link).
export async function ofLinkedStudent(req, res) {
  res.json({ tests: await mockTestService.listMockTests(req.linkedStudentId) });
}
