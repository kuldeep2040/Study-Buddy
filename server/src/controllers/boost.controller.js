// Boosts. Student side: list / hide / reply (thank). Supporter side: send (to a linked student).
import * as boostService from '../services/boost.service.js';

// Student
export async function listMine(req, res) {
  res.json(await boostService.listUnseenBoosts(req.user));
}
export async function listEarlier(req, res) {
  res.json(await boostService.listEarlierBoosts(req.user, req.valid.query.limit));
}
export async function markSeen(req, res) {
  res.json(await boostService.markSeen(req.user, req.valid.body.ids));
}
export async function reply(req, res) {
  const { reply: quick, text } = req.valid.body;
  res.json(await boostService.replyToBoost(req.user, req.valid.params.boostId, { quick: quick ?? null, text: text ?? null }));
}
export async function thank(req, res) {
  res.json(await boostService.thankBoost(req.user, req.valid.params.boostId));
}

// Supporter (route is behind requireLinkedStudent; createBoost checks the link again itself,
// because the Telegram bot calls it without that middleware)
export async function send(req, res) {
  const { preset, text } = req.valid.body;
  const result = await boostService.createBoost({
    supporterId: req.user.id,
    studentId: req.linkedStudentId,
    preset: preset ?? null,
    text: text ?? null,
    source: 'app',
  });
  res.status(201).json(result);
}
