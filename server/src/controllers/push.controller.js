// /api/push/* — the logged-in student's own devices. Thin: HTTP in, service call, HTTP out.
import * as pushService from '../services/push.service.js';
import { AppError } from '../utils/AppError.js';

export function config(req, res) {
  res.json(pushService.getPushConfig());
}

export async function subscribe(req, res) {
  if (!pushService.getPushConfig().enabled) throw new AppError(503, 'Notifications are not set up on the server yet');
  res.status(201).json(await pushService.saveSubscription(req.user, req.valid.body.subscription, req.get('user-agent')));
}

export async function unsubscribe(req, res) {
  res.json(await pushService.removeSubscription(req.user, req.valid.body.endpoint));
}

/** "Send me a test notification" — so the student can check it works on this phone. */
export async function test(req, res) {
  if (!pushService.getPushConfig().enabled) throw new AppError(503, 'Notifications are not set up on the server yet');
  const result = await pushService.sendPushToUser(
    req.user.id,
    { title: '🔔 Study Buddy', body: 'Notifications are working! You’ll hear from us like this.', tag: 'test', kind: 'test' },
    { ttlSeconds: 60 },
  );
  res.json(result);
}
