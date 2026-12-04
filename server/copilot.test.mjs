import test from 'node:test';
import assert from 'node:assert/strict';
import { createCopilotAnalyst, copilotPermission } from './copilot.mjs';
import { InvestigationEngine } from './engine.mjs';

function runtime({ authenticated = true, readRunbook = true } = {}) {
  const observed = {};
  const client = {
    start: async () => {}, getAuthStatus: async () => ({ isAuthenticated: authenticated }), stop: async () => { observed.stopped = true; },
    createSession: async config => {
      observed.config = config;
      return { sessionId: 'mock-session', abort: async () => {}, sendAndWait: async () => {
        observed.evidence = await config.tools.definitions[0].handler({});
        if (readRunbook) observed.runbook = await config.tools.definitions[1].handler({});
        return { data: { content: JSON.stringify({ summary: 'Release correlation, not proven cause.', nextSteps: ['Check migration compatibility.'], evidenceIds: ['DD-01'] }) } };
      } };
    }
  };
  return { observed, analyst: createCopilotAnalyst({ clientFactory: () => client, token: 'test-only-not-a-real-credential' }) };
}

test('Copilot adapter passes redacted evidence and existing checklist through restricted tools', async () => {
  const { observed, analyst } = runtime();
  const engine = new InvestigationEngine({ copilotAnalyst: analyst });
  const incident = await engine.investigate('INC-1042', 'copilot');
  assert.equal(incident.analysis.provider, 'GitHub Copilot');
  assert.equal(incident.analysis.provenance.sessionId, 'mock-session');
  assert.equal(incident.analysis.provenance.toolReads.length, 2);
  assert.match(JSON.stringify(observed.evidence), /REDACTED/);
  assert.ok(observed.runbook.checklist.some(step => step.includes('migrations')));
  assert.deepEqual(observed.config.tools.availableTools, ['custom:read_incident_evidence', 'custom:read_incident_runbook']);
  assert.equal(observed.config.github.fetchManagedSettings, true);
  assert.equal(observed.stopped, true);
});

test('Copilot denies shell, edits, unknown tools and managed human approval', () => {
  for (const request of [{ kind: 'shell' }, { kind: 'write' }, { kind: 'read' }, { kind: 'url' }, { kind: 'custom-tool', toolName: 'anything' }, { kind: 'custom-tool', toolName: 'read_incident_runbook', managedApprovalRequired: true }]) assert.equal(copilotPermission(request).kind, 'reject');
  assert.equal(copilotPermission({ kind: 'custom-tool', toolName: 'read_incident_runbook' }).kind, 'approve-once');
});

test('Copilot fails closed without authentication or a runbook read', async () => {
  for (const options of [{ authenticated: false }, { readRunbook: false }]) {
    const { observed, analyst } = runtime(options);
    const engine = new InvestigationEngine({ copilotAnalyst: analyst });
    await assert.rejects(engine.investigate('INC-1042', 'copilot'), /not signed in|did not read both/);
    assert.equal(engine.get('INC-1042').analysis, null);
    assert.equal(engine.get('INC-1042').status, 'new');
    assert.equal(observed.stopped, true);
  }
});