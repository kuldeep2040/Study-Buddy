// Tells Telegram where our webhook lives. Run ONCE after deploying (and again if the URL changes):
//
//   npm run telegram:webhook -- https://your-app.onrender.com     → register the webhook
//   npm run telegram:webhook -- --info                             → show the current status
//   npm run telegram:webhook -- --delete                           → remove it
//
// Reads TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET from server/.env. Never prints them.
import { env } from '../src/config/env.js';

const arg = process.argv[2];
const api = (method, body) =>
  fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  }).then((response) => response.json());

if (!arg) {
  console.error('Usage: npm run telegram:webhook -- <https://server-url> | --info | --delete');
  process.exit(1);
}

if (arg === '--info') {
  const { result } = await api('getWebhookInfo');
  console.log({
    url: result.url || '(none)',
    pendingUpdates: result.pending_update_count,
    lastError: result.last_error_message ?? null,
    allowedUpdates: result.allowed_updates ?? '(all)', // must include callback_query for the boost buttons
  });
} else if (arg === '--delete') {
  console.log((await api('deleteWebhook')).description);
} else {
  if (!arg.startsWith('https://')) {
    console.error('The server URL must start with https:// (Telegram only calls secure URLs).');
    process.exit(1);
  }
  const url = `${arg.replace(/\/+$/, '')}/api/telegram/webhook`;
  const result = await api('setWebhook', {
    url,
    secret_token: env.TELEGRAM_WEBHOOK_SECRET,
    // text messages + button taps ("💪 Send a boost"). Without callback_query, taps never reach us.
    allowed_updates: ['message', 'callback_query'],
    drop_pending_updates: true,
  });
  console.log(result.ok ? `✅ Webhook set to ${url}` : `❌ ${result.description}`);

  // The command list Telegram shows when the supporter types "/" in the chat.
  const commands = await api('setMyCommands', {
    commands: [
      { command: 'boost', description: 'Send a boost to your student 💪' },
      { command: 'cancel', description: 'Cancel writing a boost' },
    ],
  });
  console.log(commands.ok ? '✅ Bot commands set (/boost, /cancel)' : `❌ setMyCommands: ${commands.description}`);
}
