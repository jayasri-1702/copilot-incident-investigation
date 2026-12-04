import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from './app.mjs';
import { createAnalyst } from './analyst.mjs';
import { createPublicDemo, startPublicDemo } from './public-demo.mjs';
import { once } from 'node:events';

test('public demo startup supports Render without enabling AI or weakening host checks', async () => {
  for (const render of [false, true]) {
    const server = startPublicDemo(render
      ? { RENDER: 'true', RENDER_EXTERNAL_URL: 'https://demo.onrender.com', PORT: '0' }
      : { PUBLIC_DEMO_ORIGIN: 'https://demo.onrender.com', PORT: '0' });
    try {
      await once(server, 'listening');
      assert.equal(server.address().address, render ? '0.0.0.0' : '127.0.0.1');
      await request(server).get('/api/state').set('Host', 'foreign.example').expect(403);
      const state = await request(server).get('/api/state').set('Host', 'demo.onrender.com').expect(200);
      assert.equal(state.body.copilotAvailable, false);
      assert.equal(state.body.aiConfigured, false);
    } finally {
      await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    }
  }
  assert.throws(() => startPublicDemo({ PORT: 'invalid' }), /Invalid public preview port/);
});

test('public demo isolates sessions, rejects foreign access and has no AI analyst', async () => {
  const app = createPublicDemo({ publicOrigin: 'https://demo.example', maxSessions: 2 });
  await request(app).get('/api/state').expect(403);
  const first = await request(app).get('/api/state').set('Host', 'demo.example').expect(200);
  assert.equal(first.body.copilotAvailable, false);
  assert.equal(first.body.aiConfigured, false);
  const cookie = first.headers['set-cookie'][0].split(';')[0];
  await post(app, '/api/reset').set('Host', 'demo.example').set('Cookie', cookie).set('Origin', 'https://foreign.example').expect(403);
  await post(app, '/api/incidents/INC-1042/investigate', { mode: 'copilot' }).set('Host', 'demo.example').set('Cookie', cookie).set('Origin', 'https://demo.example').expect(503);
  await post(app, '/api/paused', { paused: true }).set('Host', 'demo.example').set('Cookie', cookie).set('Origin', 'https://demo.example').expect(200);
  const second = await request(app).get('/api/state').set('Host', 'demo.example').expect(200);
  assert.equal(second.body.paused, false);
  await request(app).get('/api/state').set('Host', 'demo.example').expect(503);
});

const post = (app, path, body = {}) => request(app).post(path).set('x-signaldesk-client', 'local-ui').send(body);

test('HTTP workflow enforces investigation and approval gates', async () => {
  const app = createApp();
  await post(app, '/api/incidents/INC-1042/approve', { phrase: 'APPROVE INC-1042' }).expect(409);
  await post(app, '/api/incidents/INC-1042/investigate').expect(200);
  await post(app, '/api/incidents/INC-1042/propose').expect(200);
  await post(app, '/api/incidents/INC-1042/verify').expect(409);
  await post(app, '/api/incidents/INC-1042/approve', { phrase: 'APPROVE INC-1042' }).expect(200);
  const response = await post(app, '/api/incidents/INC-1042/verify').expect(200);
  assert.equal(response.body.incidents[0].verification.simulated, true);
  const exported = await request(app).get('/api/export').expect(200);
  assert.match(exported.headers['content-disposition'], /attachment/);
});

test('foreign origins and missing client headers are rejected', async () => {
  const app = createApp();
  await request(app).post('/api/reset').send({}).expect(403);
  await post(app, '/api/reset').set('Origin', 'https://untrusted.example').expect(403);
  await request(app).get('/api/state').set('Host', 'untrusted.example').expect(403);
});

test('Copilot API mode uses its own analyst and preserves it across reset', async () => {
  let calls = 0;
  const app = createApp({ copilotAnalyst: async input => {
    calls += 1;
    assert.ok(input.runbook.checklist.length);
    return { summary: 'Mocked Copilot assessment for routing test.', nextSteps: ['Review migration compatibility.'], evidenceIds: ['DD-01'] };
  } });
  for (const iteration of [1, 2]) {
    const response = await post(app, '/api/incidents/INC-1042/investigate', { mode: 'copilot' }).expect(200);
    assert.equal(response.body.incidents[0].analysis.provider, 'GitHub Copilot');
    assert.equal(calls, iteration);
    await post(app, '/api/reset').expect(200);
  }
  const unavailable = await post(createApp(), '/api/incidents/INC-1042/investigate', { mode: 'copilot' }).expect(503);
  assert.match(unavailable.body.error, /No replay fallback/);
});

test('strict API inputs, unknown incident and pause switch', async () => {
  const app = createApp();
  await post(app, '/api/paused', { paused: 'yes' }).expect(400);
  await post(app, '/api/incidents/INC-1042/investigate', { mode: 'unknown' }).expect(400);
  await post(app, '/api/incidents/missing/investigate').expect(404);
  await post(app, '/api/paused', { paused: true }).expect(200);
  await post(app, '/api/incidents/INC-1042/investigate').expect(423);
});

test('optional Azure request uses deployment, structured response and no tools', async () => {
  let sent;
  const analyst = createAnalyst({ AZURE_OPENAI_ENDPOINT: 'https://demo.openai.azure.com', AZURE_OPENAI_API_KEY: 'fixture-only', AZURE_OPENAI_DEPLOYMENT: 'demo-deployment' }, async (url, options) => {
    sent = { url: String(url), options };
    return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ summary: 'Hypothesis', nextSteps: ['Review'], evidenceIds: ['DD-01'] }) } }] }) };
  });
  assert.equal((await analyst({ evidence: [] })).summary, 'Hypothesis');
  assert.equal(sent.url, 'https://demo.openai.azure.com/openai/v1/chat/completions');
  const payload = JSON.parse(sent.options.body);
  assert.equal(payload.model, 'demo-deployment');
  assert.equal(payload.tools, undefined);
  assert.equal(createAnalyst({}), undefined);
});

test('Azure errors do not expose provider bodies or credentials', async () => {
  const env = { AZURE_OPENAI_ENDPOINT: 'https://demo.openai.azure.com', AZURE_OPENAI_API_KEY: 'fixture-only', AZURE_OPENAI_DEPLOYMENT: 'demo' };
  const analyst = createAnalyst(env, async () => ({ ok: false, status: 401 }));
  await assert.rejects(analyst({}), /HTTP 401/);
  assert.throws(() => createAnalyst({ ...env, AZURE_OPENAI_ENDPOINT: 'http://localhost:1234' }), /HTTPS Azure/);
});