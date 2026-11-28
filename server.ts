import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

// In-memory store for first-run claimed admin credentials (scrypt salted hash)
let claimedAdmin: { email: string; salt: string; hash: string } | null = null;
const activeTokens = new Map<string, { email: string; exp: number }>();

// Simple in-memory rate limiter for login attempts
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function hashSha256(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function safeEqualText(a: string, b: string): boolean {
  return crypto.timingSafeEqual(hashSha256(a), hashSha256(b));
}

function verifyScryptPassword(
  password: string,
  salt: string,
  expectedHashHex: string,
): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function issueSessionToken(email: string): string {
  const jti = crypto.randomBytes(16).toString('hex');
  const exp = Date.now() + TOKEN_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({ jti, email, exp }),
    'utf8',
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  activeTokens.set(jti, { email, exp });
  return `${payload}.${sig}`;
}

function verifySessionToken(
  token: string,
): { jti: string; email: string; exp: number } | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8'),
    );
    if (!decoded || !decoded.jti || !decoded.exp) return null;
    if (Date.now() > Number(decoded.exp)) {
      activeTokens.delete(decoded.jti);
      return null;
    }
    if (!activeTokens.has(decoded.jti)) return null;
    return decoded;
  } catch {
    return null;
  }
}

function getEnvCredentials() {
  const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const envPassword = process.env.ADMIN_PASSWORD || '';
  return {
    envEmail,
    envPassword,
    hasEnvPassword: envPassword.length > 0,
  };
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  entry.count += 1;
  return entry.count <= 20;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/admin/status', (_req, res) => {
    const { hasEnvPassword } = getEnvCredentials();
    res.json({
      configured: hasEnvPassword,
      claimed: Boolean(claimedAdmin),
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    const { hasEnvPassword } = getEnvCredentials();
    if (hasEnvPassword || claimedAdmin) {
      res.status(409).json({
        error: 'Admin credentials are already configured.',
      });
      return;
    }

    const email =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : '';
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid admin email ID.' });
      return;
    }
    if (password.length < 8) {
      res
        .status(400)
        .json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    claimedAdmin = { email, salt, hash };

    const token = issueSessionToken(email);
    res.status(201).json({ token, email });
  });

  app.post('/api/admin/login', (req, res) => {
    const clientIp = req.ip || 'local';
    if (!checkRateLimit(clientIp)) {
      res
        .status(429)
        .json({ error: 'Too many sign-in attempts. Please wait a minute.' });
      return;
    }

    const email =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : '';
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res
        .status(400)
        .json({ error: 'Both admin ID and password are required.' });
      return;
    }

    const { envEmail, envPassword, hasEnvPassword } = getEnvCredentials();

    if (hasEnvPassword) {
      const emailMatches = envEmail ? safeEqualText(email, envEmail) : true;
      const passwordMatches = safeEqualText(password, envPassword);
      if (!emailMatches || !passwordMatches) {
        res.status(401).json({ error: 'Invalid admin ID or password.' });
        return;
      }
      const token = issueSessionToken(email);
      res.json({ token, email });
      return;
    }

    if (!claimedAdmin) {
      res.status(403).json({
        error: 'Admin account has not been claimed yet.',
      });
      return;
    }

    const emailMatches = safeEqualText(email, claimedAdmin.email);
    const passwordMatches = verifyScryptPassword(
      password,
      claimedAdmin.salt,
      claimedAdmin.hash,
    );

    if (!emailMatches || !passwordMatches) {
      res.status(401).json({ error: 'Invalid admin ID or password.' });
      return;
    }

    const token = issueSessionToken(claimedAdmin.email);
    res.json({ token, email: claimedAdmin.email });
  });

  app.get('/api/admin/verify', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';
    const session = verifySessionToken(token);
    if (!session) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.json({ authenticated: true, email: session.email });
  });

  app.post('/api/admin/logout', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';
    const session = verifySessionToken(token);
    if (session) {
      activeTokens.delete(session.jti);
    }
    res.json({ ok: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Zestwell server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
