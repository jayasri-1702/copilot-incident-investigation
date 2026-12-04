import express from 'express';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createApp } from './app.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

export function createPublicDemo({ publicOrigin, maxSessions = 100 } = {}) {
  const origin = new URL(publicOrigin);
  if (origin.protocol !== 'https:' || origin.origin !== publicOrigin) throw new Error('An exact HTTPS public origin is required.');
  const app = express();
  const sessions = new Map();
  let windowStart = Date.now();
  let requests = 0;
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'Cache-Control': 'no-store' });
    if (req.get('host') !== origin.host) return res.status(403).json({ error: 'Unexpected public host.' });
    if (Date.now() - windowStart > 60000) { windowStart = Date.now(); requests = 0; }
    if (++requests > 600) return res.status(429).json({ error: 'Demo is busy. Please try again in a minute.' });
    next();
  });
  app.use((req, res, next) => {
    if (!req.path.startsWith('/api/')) return next();
    if (!['GET', 'POST'].includes(req.method)) return res.sendStatus(405);
    if (req.method === 'POST' && (req.get('origin') !== publicOrigin || req.get('x-signaldesk-client') !== 'local-ui')) return res.status(403).json({ error: 'Same-origin demo client required.' });
    const now = Date.now();
    for (const [key, session] of sessions) if (now - session.lastSeen > 1800000) sessions.delete(key);
    let sessionId = (req.get('cookie') ?? '').split(';').map(value => value.trim()).find(value => value.startsWith('demo-session='))?.slice('demo-session='.length);
    if (!sessions.has(sessionId)) {
      if (sessions.size >= maxSessions) return res.status(503).json({ error: 'Demo capacity reached. Try again later.' });
      sessionId = randomUUID();
      sessions.set(sessionId, { app: createApp(), lastSeen: now, actions: 0 });
      res.cookie('demo-session', sessionId, { httpOnly: true, secure: true, sameSite: 'strict', maxAge: 1800000 });
    }
    const session = sessions.get(sessionId);
    session.lastSeen = now;
    if (++session.actions > 300) return res.status(429).json({ error: 'This demo session has reached its request limit.' });
    req.headers.host = '127.0.0.1';
    if (req.headers.origin) req.headers.origin = 'http://127.0.0.1';
    return session.app(req, res, next);
  });
  app.get('/', async (_req, res) => {
    const html = await readFile(path.join(root, 'dist/index.html'), 'utf8');
    const banner = '<div role="note" style="background:#fff3cd;color:#594500;padding:12px 20px;font:14px sans-serif;text-align:center">Public interactive preview: synthetic evidence and runbook replay. Live Copilot is disabled here; the submitted video shows verified Copilot investigations. No production connections.</div>';
    res.type('html').send(html.replace('<body>', `<body>${banner}`));
  });
  app.use('/assets', express.static(path.join(root, 'dist/assets'), { index: false, dotfiles: 'deny' }));
  app.use((_req, res) => res.sendStatus(404));
  return app;
}

export function startPublicDemo(env = process.env) {
  const publicOrigin = env.PUBLIC_DEMO_ORIGIN || env.RENDER_EXTERNAL_URL;
  const port = Number(env.PORT ?? 4177);
  const host = env.RENDER === 'true' ? '0.0.0.0' : '127.0.0.1';
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid public preview port.');
  return createPublicDemo({ publicOrigin }).listen(port, host);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = startPublicDemo();
  server.on('listening', () => console.log(`Credential-free public preview listening on ${server.address().address}:${server.address().port}`));
}