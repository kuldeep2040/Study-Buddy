// HTTP layer for the revision planner (logic in services/revision.service.js).
import * as revisionService from '../services/revision.service.js';

export async function today(req, res) {
  res.json(await revisionService.getRevisionsToday(req.user.id));
}

export async function listTopics(req, res) {
  res.json({ topics: await revisionService.listTopics(req.user.id) });
}

export async function addTopic(req, res) {
  res.status(201).json({ topic: await revisionService.addTopic(req.user.id, req.valid.body) });
}

export async function renameTopic(req, res) {
  res.json({ topic: await revisionService.renameTopic(req.user.id, req.valid.params.topicId, req.valid.body.name) });
}

export async function deleteTopic(req, res) {
  res.json(await revisionService.deleteTopic(req.user.id, req.valid.params.topicId));
}

// Both answer with the fresh "Revise today" list, so the screen can simply replace what it shows.
export async function markDone(req, res) {
  res.json(await revisionService.markRevisionDone(req.user.id, req.valid.params.revisionId));
}

export async function undo(req, res) {
  res.json(await revisionService.undoRevision(req.user.id, req.valid.params.revisionId));
}

// Supporter: a linked student's plan, read-only (requireLinkedStudent already checked the link).
export async function ofLinkedStudent(req, res) {
  res.json(await revisionService.getRevisionPlan(req.linkedStudentId));
}
