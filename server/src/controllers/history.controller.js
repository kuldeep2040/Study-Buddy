import { getHistory, getHistoryPage } from '../services/history.service.js';

// ?page=N → one page of the History list (5 study days); otherwise a window of calendar days
// (?days&before, used by the week, month calendar and pace check).
function load(studentId, query) {
  return query.page ? getHistoryPage(studentId, query) : getHistory(studentId, query);
}

// Student: my own history
export async function mine(req, res) {
  res.json({ ...(await load(req.user.id, req.valid.query)), serverTime: new Date().toISOString() });
}

// Supporter: a linked student's history (requireLinkedStudent already checked the link)
export async function ofLinkedStudent(req, res) {
  res.json({ ...(await load(req.linkedStudentId, req.valid.query)), serverTime: new Date().toISOString() });
}
