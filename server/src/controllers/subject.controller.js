// Every response returns the full, updated list so the UI can simply replace what it shows:
// { subjects: [{ id, name, builtIn, from, unit, chapters }], syllabuses: [{ key, label }] }
import * as subjectService from '../services/subject.service.js';

export async function list(req, res) {
  res.json(await subjectService.listSubjects(req.user.id));
}

export async function add(req, res) {
  res.status(201).json(await subjectService.addSubject(req.user.id, req.valid.body.name));
}

export async function rename(req, res) {
  res.json(await subjectService.renameSubject(req.user.id, req.valid.params.subjectId, req.valid.body.name));
}

export async function reorder(req, res) {
  res.json(await subjectService.saveSubjectOrder(req.user.id, req.valid.body.order));
}

export async function remove(req, res) {
  res.json(await subjectService.deleteSubject(req.user.id, req.valid.params.subjectId));
}
