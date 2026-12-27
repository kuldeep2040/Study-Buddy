// Checks the email setup:  npm run email:test -- you@gmail.com
import { emailEnabled } from '../src/config/env.js';
import { sendEmail } from '../src/services/email.service.js';

const to = process.argv[2];
if (!to?.includes('@')) {
  console.error('Usage: npm run email:test -- you@gmail.com');
} else if (!emailEnabled) {
  console.error('❌ EMAIL_SCRIPT_URL and EMAIL_SCRIPT_SECRET are not set in server/.env (see docs/forgot-password.md)');
} else if (await sendEmail({ to, subject: 'Study Buddy test', text: 'It works! 🎉', html: '<p>It works! 🎉</p>' })) {
  console.info('✅ Google accepted the email. Check your inbox (and spam).');
} else {
  console.error('❌ Not sent: see the reason above, and "If it doesn\'t work" in docs/forgot-password.md');
}
