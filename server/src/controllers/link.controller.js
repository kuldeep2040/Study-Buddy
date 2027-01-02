import * as linkService from '../services/link.service.js';
import { noteSecurity } from '../middleware/requestLog.js';

// Who can see whose data changes here, so every change is logged (never the invite code itself).

// Student
export async function createInvite(req, res) {
  const invite = await linkService.createInvite(req.user);
  noteSecurity(req, 'invite-created', { link: invite.linkId }, 'info');
  res.status(201).json({ invite });
}
export async function listMine(req, res) {
  res.json(await linkService.listStudentLinks(req.user));
}

// Supporter, or a student who becomes one with this code
export async function redeem(req, res) {
  let result;
  try {
    result = await linkService.redeemInvite(req.user, req.valid.body.code);
  } catch (error) {
    // 400 = invalid / expired / used code (someone guessing codes shows up as many of these)
    if (error?.statusCode === 400 || error?.statusCode === 409) noteSecurity(req, 'invite-redeem-failed');
    throw error;
  }
  if (result.user) noteSecurity(req, 'profile-added', { profile: 'supporter' }, 'info');
  noteSecurity(req, 'link-started', { link: result.linkId, student: result.student?.id }, 'info');
  res.status(201).json(result);
}

// Either side
export async function end(req, res) {
  const { ended, message } = await linkService.endLink(req.user, req.valid.params.linkId);
  noteSecurity(req, ended === 'invite' ? 'invite-cancelled' : 'link-ended', { link: req.valid.params.linkId }, 'info');
  res.json({ message });
}
export async function dismissNotice(req, res) {
  res.json(await linkService.dismissNotice(req.user, req.valid.params.linkId));
}
