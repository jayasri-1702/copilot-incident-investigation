import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { InvestigationEngine, redact, validateProposal } from './engine.mjs';

test('rollout investigation -> proposal -> review -> recovery replay', async () => {
  const engine = new InvestigationEngine();
  const incident = await engine.investigate('INC-1042');
  assert.equal(incident.analysis.provider, 'Runbook replay');
  assert.ok(incident.evidence.at(-1).detail.includes('[REDACTED]'));
  engine.propose(incident.id);
  assert.match(incident.draft.diff, /-  tag: "2.8.1"/);
  assert.match(incident.draft.diff, /\+  tag: "2.8.0"/);
  assert.throws(() => engine.verify(incident.id), /Human review/);
  assert.throws(() => engine.approve(incident.id, 'yes'), /does not match/);
  engine.approve(incident.id, 'APPROVE INC-1042');
  engine.verify(incident.id);
  assert.equal(incident.status, 'replay-complete');
  assert.equal(incident.verification.simulated, true);
  assert.equal(engine.snapshot().policy.externalWrites, false);
});

test('no unsupported fix for a scaling ceiling or credential renewal', async () => {
  for (const id of ['INC-1043', 'OPS-317']) {
    const engine = new InvestigationEngine();
    await engine.investigate(id);
    const incident = engine.propose(id);
    assert.equal(incident.status, 'escalated');
    assert.equal(incident.draft, null);
    assert.ok(incident.ticket.checklist.length);
  }
});

test('kill switch prevents new investigation and proposal mutations', async () => {
  const engine = new InvestigationEngine();
  await engine.investigate('INC-1042');
  engine.pause(true);
  assert.throws(() => engine.propose('INC-1042'), /paused/);
  await assert.rejects(engine.investigate('SEC-208'), /paused/);
  engine.pause(false);
  assert.ok(engine.propose('INC-1042').draft);
});

test('protected paths and secret content cannot be proposed', () => {
  for (const path of ['bootstrap/root.yaml', '../values.yaml', 'apps/checkout-api/../../secret.yaml']) {
    assert.throws(() => validateProposal({ path, before: 'a', after: 'b' }), /Protected/);
  }
  assert.throws(() => validateProposal({ path: 'apps/checkout-api/values.staging.yaml', before: 'a', after: 'password: demo' }), /Secret/);
});

test('repeated webhook event is deduplicated', () => {
  const engine = new InvestigationEngine();
  assert.equal(engine.ingest({ scenario: 'INC-1042', eventId: 'evt-1' }).deduplicated, false);
  assert.equal(engine.ingest({ scenario: 'INC-1042', eventId: 'evt-1' }).deduplicated, true);
  assert.equal(engine.get('INC-1042').duplicateCount, 1);
});

test('secrets are redacted before optional AI analysis', async () => {
  let received;
  const engine = new InvestigationEngine({ analyst: async evidence => {
    received = evidence;
    return { summary: 'Possible regression; token=demo-sensitive', nextSteps: ['Review rollback'], evidenceIds: ['DD-01'] };
  } });
  const result = await engine.investigate('INC-1042', 'ai');
  assert.ok(!JSON.stringify(received).includes('demo-secret-not-a-real-token'));
  assert.ok(!result.analysis.summary.includes('demo-sensitive'));
});

test('unsupported AI citations fail closed with bounded retries', async () => {
  const engine = new InvestigationEngine({ analyst: async () => ({ summary: 'Fabricated', nextSteps: ['Review'], evidenceIds: ['NONEXISTENT'] }) });
  await assert.rejects(engine.investigate('INC-1042', 'ai'), /unsupported evidence/);
  await assert.rejects(engine.investigate('INC-1042', 'ai'), /unsupported evidence/);
  await assert.rejects(engine.investigate('INC-1042', 'ai'), /retry limit/);
  assert.equal(engine.get('INC-1042').draft, null);
});

test('audit entries form a verifiable in-memory hash chain', async () => {
  const engine = new InvestigationEngine();
  await engine.investigate('INC-1042');
  let previous = 'genesis';
  for (const entry of engine.audit) {
    const { hash, ...payload } = entry;
    assert.equal(payload.previousHash, previous);
    assert.equal(hash, createHash('sha256').update(JSON.stringify(payload)).digest('hex'));
    previous = hash;
  }
});

test('redacts supported bearer, key and GitHub token patterns', () => {
  assert.equal(redact('Bearer abc123'), 'Bearer [REDACTED]');
  assert.equal(redact('api_key="value"'), 'api_key=[REDACTED]');
  assert.equal(redact('ghp_abc123'), '[REDACTED]');
});