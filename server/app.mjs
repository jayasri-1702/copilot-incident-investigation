import express from 'express';
import { InvestigationEngine, WorkflowError } from './engine.mjs';

export function createApp({ analyst, copilotAnalyst } = {}) {
  const app = express();
  let engine = new InvestigationEngine({ analyst, copilotAnalyst });
  app.disable('x-powered-by');
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    res.set('X-Content-Type-Options', 'nosniff');
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.get('host') ?? '')) return res.status(403).json({ error: 'Local access only.' });
    if (req.method !== 'GET') {
      const origin = req.get('origin');
      if (req.get('x-signaldesk-client') !== 'local-ui' || (origin && origin !== `http://${req.get('host')}`)) return res.status(403).json({ error: 'Same-origin local client required.' });
    }
    next();
  });
  app.use(express.json({ limit: '16kb' }));
  app.get('/api/state', (_req, res) => res.json(engine.snapshot()));
  app.get('/api/export', (_req, res) => res.attachment('signaldesk-evidence.json').json({ exportedAt: new Date().toISOString(), disclaimer: 'Synthetic replay evidence. No external deployments or recovery verified.', ...engine.snapshot() }));
  app.post('/api/incidents/:id/investigate', async (req, res) => {
    const mode = req.body?.mode ?? 'replay';
    if (!['replay', 'ai', 'copilot'].includes(mode)) throw new WorkflowError('Unsupported analysis mode.', 400);
    await engine.investigate(req.params.id, mode);
    res.json(engine.snapshot());
  });
  app.post('/api/incidents/:id/propose', (req, res) => { engine.propose(req.params.id); res.json(engine.snapshot()); });
  app.post('/api/incidents/:id/approve', (req, res) => { engine.approve(req.params.id, req.body?.phrase); res.json(engine.snapshot()); });
  app.post('/api/incidents/:id/verify', (req, res) => { engine.verify(req.params.id); res.json(engine.snapshot()); });
  app.post('/api/paused', (req, res) => {
    if (typeof req.body?.paused !== 'boolean') throw new WorkflowError('paused must be a boolean.', 400);
    engine.pause(req.body.paused); res.json(engine.snapshot());
  });
  app.post('/api/replay-alert', (req, res) => { const routed = engine.ingest(req.body ?? {}); res.json({ ...engine.snapshot(), routed }); });
  app.post('/api/reset', (_req, res) => { engine = new InvestigationEngine({ analyst, copilotAnalyst }); res.json(engine.snapshot()); });
  app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found.' }));
  app.use((error, _req, res, _next) => {
    const status = error.status ?? 500;
    res.status(status).json({ error: error instanceof WorkflowError ? error.message : status === 413 ? 'Request too large.' : status === 400 ? 'Invalid JSON request.' : 'Unexpected server error. No external action was executed.' });
  });
  return app;
}