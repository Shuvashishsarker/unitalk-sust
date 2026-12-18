import crypto from 'crypto';
import http from 'http';
import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { WebSocketServer } from 'ws';
import { SUST_DEPARTMENTS, isValidSustEmail } from '../shared/sustData';
import { checkMessageSafety } from '../shared/safety';
import { store } from './store';
import { matchmaker } from './matchmaker';

const PORT = Number(process.env.PORT || 3001);
const COOKIE_SECRET = process.env.COOKIE_SECRET || 'unitalk-sust-cookie-secret-v1';
const ENFORCE_BD_ONLY = process.env.ENFORCE_BD_ONLY === 'true';
const IS_PROD = process.env.NODE_ENV === 'production';

const app = express();
app.set('trust proxy', 1);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());

// Health check for Render
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, uptime: Math.floor(process.uptime()), online: matchmaker.getOnlineCount() });
});

// Optional BD-only IP geo check when behind Cloudflare/Vercel in production
app.use('/api', (req, res, next) => {
  if (!ENFORCE_BD_ONLY) return next();
  const country = String(
    req.headers['cf-ipcountry'] || req.headers['x-vercel-ip-country'] || 'BD'
  ).toUpperCase();
  if (country !== 'BD' && country !== 'LOCAL') {
    return res.status(403).json({
      error: 'BD_ONLY',
      message:
        'UniTalk SUST is restricted to Bangladesh IPs. Disable VPN, Cloudflare WARP (1.1.1.1), or iCloud Private Relay.',
    });
  }
  return next();
});

// Pending OTP codes in RAM for @student.sust.edu verification (10-min expiry)
const pendingVerifications = new Map<
  string,
  { email: string; domain: string; code: string; expiresAt: number; departmentCode?: string }
>();

function signSessionToken(emailHash: string): string {
  const sig = crypto
    .createHmac('sha256', COOKIE_SECRET)
    .update(emailHash)
    .digest('hex')
    .slice(0, 24);
  return `${emailHash}.${sig}`;
}

function verifySessionToken(token?: string): string | null {
  if (!token || !token.includes('.')) return null;
  const [emailHash, sig] = token.split('.');
  if (!emailHash || !sig) return null;
  const expected = crypto
    .createHmac('sha256', COOKIE_SECRET)
    .update(emailHash)
    .digest('hex')
    .slice(0, 24);
  if (sig !== expected) return null;
  return emailHash;
}

function getAuthEmailHash(req: express.Request): string | null {
  const cookieToken = req.cookies?.unitalk_sust_auth as string | undefined;
  return verifySessionToken(cookieToken);
}

// --- Public Metadata Routes ---
app.get('/robots.txt', (_req, res) => {
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /chat',
      'Disallow: /settings',
      'Disallow: /buddies',
      'Disallow: /auth-complete',
      'Disallow: /admin',
      'Disallow: /api/',
      'Disallow: /ws/',
      '',
    ].join('\n')
  );
});

app.get('/llms.txt', (_req, res) => {
  res.type('text/plain').send(
    [
      '# UniTalk SUST',
      '',
      'Anonymous, anti-dating, text-first campus chat built exclusively for Shahjalal University of Science & Technology (SUST), Sylhet students across all 28 departments.',
      '',
      '## Core Guarantees',
      '- Zero-Snooping Ephemeral RAM Chats (wiped on disconnect)',
      '- 45-Message Report Capture Only',
      '- Pre-Send Anti-Dating & Contact Safety Shield',
      '- Optional Official @student.sust.edu / @sust.edu Mail Verification (hashed, @gmail.com blocked)',
      '- 28 Official SUST Departments Supported',
    ].join('\n')
  );
});

// --- REST API ---
app.get('/api/stats', (req, res) => {
  const shouldIncrement = req.query.visit === '1';
  const totalVisits = shouldIncrement ? store.incrementVisits() : store.getTotalVisits();
  res.json({
    onlineCount: matchmaker.getOnlineCount(),
    totalVisits,
    departmentsCount: SUST_DEPARTMENTS.length,
  });
});

app.get('/api/departments', (_req, res) => {
  res.json({ departments: SUST_DEPARTMENTS });
});

app.post('/api/safety/check', (req, res) => {
  const text = String(req.body?.text ?? '');
  const allowContacts = Boolean(req.body?.allowContacts);
  const result = checkMessageSafety(text, { allowContacts });
  res.json(result);
});

// --- SUST Mail Verification (blocks @gmail.com, accepts @student.sust.edu / @sust.edu) ---
app.post('/api/auth/sust-mail/request', (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const departmentCode = String(req.body?.departmentCode ?? 'CSE').toUpperCase();
  const check = isValidSustEmail(email);

  if (!check.valid || !check.domain) {
    return res.status(400).json({
      ok: false,
      error: check.reason || 'Invalid SUST email.',
    });
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  pendingVerifications.set(email, {
    email,
    domain: check.domain,
    code,
    expiresAt: Date.now() + 10 * 60 * 1000,
    departmentCode,
  });

  // In local/dev mode (without SMTP/Google OAuth configured), return devCode so the user can verify instantly
  const hasGoogleOAuth = Boolean(process.env.GOOGLE_CLIENT_ID);
  res.json({
    ok: true,
    domain: check.domain,
    message: `Verification code generated for ${email}`,
    devCode: hasGoogleOAuth ? undefined : code,
  });
});

app.post('/api/auth/sust-mail/verify', (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const code = String(req.body?.code ?? '').trim();

  const pending = pendingVerifications.get(email);
  if (!pending) {
    return res.status(400).json({ ok: false, error: 'No pending verification found. Request a new code.' });
  }
  if (Date.now() > pending.expiresAt) {
    pendingVerifications.delete(email);
    return res.status(400).json({ ok: false, error: 'Verification code expired. Please request a new one.' });
  }
  if (pending.code !== code) {
    return res.status(400).json({ ok: false, error: 'Invalid 6-digit verification code.' });
  }

  pendingVerifications.delete(email);

  const user = store.getOrCreateVerifiedUser(
    pending.email,
    pending.domain,
    pending.departmentCode || 'CSE'
  );
  const token = signSessionToken(user.emailHash);

  res.cookie('unitalk_sust_auth', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: IS_PROD,
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });

  res.json({
    ok: true,
    emailDomain: user.emailDomain,
    profile: user.profile,
  });
});

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie('unitalk_sust_auth');
  res.json({ ok: true });
});

// Profile persistence — returns 401 when unauthenticated (same privacy model as VarsityAdda)
app.get('/api/profile', (req, res) => {
  const emailHash = getAuthEmailHash(req);
  if (!emailHash) {
    return res.status(401).json({
      error: 'UNAUTHENTICATED',
      message: 'Verify official SUST Mail to persist profile & Saved Friends.',
    });
  }
  const user = store.getVerifiedUser(emailHash);
  if (!user) {
    return res.status(401).json({ error: 'UNAUTHENTICATED' });
  }
  return res.json({
    verifiedSustMail: true,
    emailDomain: user.emailDomain,
    profile: user.profile,
  });
});

app.put('/api/profile', (req, res) => {
  const emailHash = getAuthEmailHash(req);
  if (!emailHash) {
    return res.status(401).json({ error: 'UNAUTHENTICATED' });
  }
  const updated = store.updateVerifiedProfile(emailHash, req.body ?? {});
  if (!updated) {
    return res.status(404).json({ error: 'NOT_FOUND' });
  }
  return res.json({
    ok: true,
    profile: updated.profile,
  });
});

// Saved Friends / Buddies — auth-gated behind verified SUST Mail
app.get('/api/buddies', (req, res) => {
  const emailHash = getAuthEmailHash(req);
  if (!emailHash) {
    return res.status(401).json({
      error: 'UNAUTHENTICATED',
      message: 'Verify SUST Mail for Saved Friends.',
    });
  }
  const user = store.getVerifiedUser(emailHash);
  if (!user) {
    return res.status(401).json({ error: 'UNAUTHENTICATED' });
  }
  const buddies = user.buddies.map((b) => ({
    ...b,
    online:
      b.partnerHash === 'demo-sust-swe-partner'
        ? true
        : matchmaker.isEmailHashOnline(b.partnerHash),
  }));
  return res.json({ buddies });
});

app.delete('/api/buddies/:id', (req, res) => {
  const emailHash = getAuthEmailHash(req);
  if (!emailHash) {
    return res.status(401).json({ error: 'UNAUTHENTICATED' });
  }
  const removed = store.removeBuddy(emailHash, req.params.id);
  res.json({ ok: removed });
});

// Serve static Vite build if present
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/ws')) {
      return next();
    }
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// --- HTTP + WebSocket Server ---
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

function parseCookieHeader(cookieHeader?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = decodeURIComponent(part.slice(idx + 1).trim());
    result[k] = v;
  }
  return result;
}

wss.on('connection', (ws, req) => {
  const cookies = parseCookieHeader(req.headers.cookie);
  const emailHash = verifySessionToken(cookies.unitalk_sust_auth) ?? undefined;
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1');

  const client = matchmaker.registerClient(ws, ip, emailHash);

  ws.on('message', (data) => {
    matchmaker.handleMessage(client.sessionId, data.toString());
  });

  ws.on('close', () => {
    matchmaker.unregisterClient(client.sessionId);
  });

  ws.on('error', () => {
    matchmaker.unregisterClient(client.sessionId);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[UniTalk SUST] Server listening on http://0.0.0.0:${PORT} (WS: /ws)`);
});
