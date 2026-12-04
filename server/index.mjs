import { fileURLToPath } from 'node:url';
import path from 'node:path';
import express from 'express';
import { createApp } from './app.mjs';
import { createAnalyst } from './analyst.mjs';
import { createCopilotAnalyst } from './copilot.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const app = createApp({ analyst: createAnalyst(), copilotAnalyst: createCopilotAnalyst() });
const port = Number(process.env.PORT ?? 4175);
if (process.argv.includes('--dev')) {
  const { createServer } = await import('vite');
  const vite = await createServer({ root, server: { middlewareMode: true }, appType: 'spa' });
  app.use(vite.middlewares);
} else {
  app.use(express.static(path.join(root, 'dist')));
  app.get('/{*path}', (_req, res) => res.sendFile(path.join(root, 'dist/index.html')));
}
app.listen(port, '127.0.0.1', () => console.log(`SignalDesk: http://127.0.0.1:${port} | synthetic evidence | external writes disabled`));