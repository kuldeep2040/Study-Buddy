// Builds the Express app: middleware first, then routes, then error handling.
// It does NOT start listening — index.js does that. Keeping them separate makes the app easier to test later.
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { apiRouter } from './routes/index.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { requestLog } from './middleware/requestLog.js';
import { PROXY_STATIONS } from './utils/connectionIp.js';

export const app = express();

// Requests reach us through Vercel, Cloudflare and Render. This number tells Express how far back to
// look for the visitor's own address (req.ip). See utils/connectionIp.js.
app.set('trust proxy', PROXY_STATIONS);

// --- Middleware (runs on every request, top to bottom) ---
app.use(requestLog); // FIRST: request id + a log line for errors and security events
app.use(helmet()); // safe HTTP headers
app.use(
  cors({
    origin: env.CLIENT_URL, // only our frontend may call the API from a browser…
    credentials: true, // …and it may send cookies
  }),
);
// Telegram's updates can be bigger than our own requests (a long message, a forwarded post), and a
// 413 there would make Telegram retry the same update over and over. The general parser below
// then skips this request, because its body is already parsed.
app.use('/api/telegram/webhook', express.json({ limit: '1mb' }));
app.use(express.json({ limit: '10kb' })); // parse JSON bodies; small limit = no huge payloads
app.use(cookieParser()); // fills req.cookies

// --- Routes ---
app.use('/api', apiRouter);

// --- Errors (must be LAST) ---
app.use(notFound); // nothing matched → 404
app.use(errorHandler); // any thrown error → clean JSON response
