import { createHash, randomUUID } from 'node:crypto';
import { fixtures } from './fixtures.mjs';

export class WorkflowError extends Error {
  constructor(message, status = 409) { super(message); this.status = status; }
}

export function redact(value) {
  return String(value)
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [REDACTED]')
    .replace(/\b(password|token|api[_-]?key|secret|authorization)\s*[:=]\s*(?:"[^"]*"|'[^']*'|[^\s;,]+)/gi, '$1=[REDACTED]')
    .replace(/\b(?:gh[pousr]_[A-Za-z0-9_]+|github_pat_[A-Za-z0-9_]+)\b/g, '[REDACTED]');
}

const allowedPaths = new Set(['apps/checkout-api/values.staging.yaml', 'apps/notification-worker/package.json']);
export function validateProposal(proposal) {
  if (!proposal || !allowedPaths.has(proposal.path)) throw new WorkflowError('Protected or unsupported path. No proposal generated.', 403);
  if (proposal.before === proposal.after) throw new WorkflowError('Proposal has no change.');
  if (/\b(?:password|api[_-]?key|secret)\s*[:=]/i.test(proposal.after)) throw new WorkflowError('Secret-like content is not permitted.', 403);
  return true;
}

function diffFor(proposal) {
  return `--- a/${proposal.path}\n+++ b/${proposal.path}\n@@ -1,${proposal.before.trimEnd().split('\n').length} +1,${proposal.after.trimEnd().split('\n').length} @@\n${proposal.before.trimEnd().split('\n').map(line => `-${line}`).join('\n')}\n${proposal.after.trimEnd().split('\n').map(line => `+${line}`).join('\n')}\n`;
}

export class InvestigationEngine {
  constructor({ analyst, copilotAnalyst } = {}) {
    this.analyst = analyst;
    this.copilotAnalyst = copilotAnalyst;
    this.paused = false;
    this.audit = [];
    this.incidents = structuredClone(fixtures).map(item => ({ ...item, status: 'new', evidence: item.evidence.map(entry => ({ ...entry, detail: redact(entry.detail) })), analysis: null, draft: null, verification: null, duplicateCount: 0 }));
    this.record('system', 'session.started', 'Local replay session. External writes disabled.');
  }
  record(incidentId, action, detail) {
    const event = { id: randomUUID(), at: new Date().toISOString(), incidentId, action, detail: redact(detail), previousHash: this.audit.at(-1)?.hash ?? 'genesis' };
    event.hash = createHash('sha256').update(JSON.stringify(event)).digest('hex');
    this.audit.push(event);
  }
  snapshot() { return { incidents: this.incidents, audit: this.audit, paused: this.paused, mode: 'replay', aiConfigured: Boolean(this.analyst), copilotAvailable: Boolean(this.copilotAnalyst), policy: { clusterWrites: false, externalWrites: false, humanReview: true, maxInvestigationAttempts: 2, allowedPaths: [...allowedPaths] } }; }
  get(id) {
    const item = this.incidents.find(incident => incident.id === id);
    if (!item) throw new WorkflowError('Incident not found.', 404);
    return item;
  }
  requireRunning() { if (this.paused) throw new WorkflowError('Investigations are paused by the operator.', 423); }
  pause(paused) { this.paused = paused; this.record('system', paused ? 'automation.paused' : 'automation.resumed', 'Operator changed the local workflow pause switch.'); }
  async investigate(id, mode = 'replay') {
    this.requireRunning();
    const incident = this.get(id);
    if (incident.status !== 'new') throw new WorkflowError('This incident already has an investigation.');
    if ((incident.attempts ?? 0) >= 2) throw new WorkflowError('Investigation retry limit reached. Escalate to the service owner.');
    incident.attempts = (incident.attempts ?? 0) + 1;
    incident.status = 'investigating';
    this.record(id, 'investigation.started', `Evidence source: fixture replay. Analysis: ${mode}. Attempt ${incident.attempts}/2.`);
    try {
      let analysis = { summary: incident.finding, nextSteps: incident.nextSteps, evidenceIds: incident.evidence.map(entry => entry.id), provider: 'Runbook replay', confidence: incident.confidence };
      if (mode === 'ai' || mode === 'copilot') {
        const analyst = mode === 'copilot' ? this.copilotAnalyst : this.analyst;
        if (!analyst) throw new WorkflowError('Requested AI provider is not configured. No replay fallback was used.', 503);
        const result = await analyst({ title: incident.title, evidence: incident.evidence, runbook: { name: incident.runbook, checklist: incident.nextSteps } });
        const ids = new Set(incident.evidence.map(entry => entry.id));
        if (!result || typeof result.summary !== 'string' || !result.summary.trim() || result.summary.length > 3000 || !Array.isArray(result.nextSteps) || !result.nextSteps.length || result.nextSteps.length > 6 || result.nextSteps.some(entry => typeof entry !== 'string' || entry.length > 500) || !Array.isArray(result.evidenceIds) || !result.evidenceIds.length || result.evidenceIds.some(entry => !ids.has(entry))) {
          throw new WorkflowError('AI returned unsupported evidence or an invalid response. No proposal was created.', 502);
        }
        analysis = { summary: redact(result.summary), nextSteps: result.nextSteps.map(redact), evidenceIds: [...new Set(result.evidenceIds)], provider: mode === 'copilot' ? 'GitHub Copilot' : 'Azure OpenAI', confidence: 'AI hypothesis; human review required', ...(mode === 'copilot' && result.provenance ? { provenance: result.provenance } : {}) };
      }
      this.requireRunning();
      incident.analysis = analysis;
      incident.status = 'investigated';
      this.record(id, 'investigation.completed', `Cited ${analysis.evidenceIds.length} evidence items. No external action executed.`);
      return incident;
    } catch (error) {
      incident.status = 'new';
      this.record(id, 'investigation.failed', 'Analysis did not complete. No mutation performed.');
      throw error;
    }
  }
  propose(id) {
    this.requireRunning();
    const incident = this.get(id);
    if (incident.status !== 'investigated') throw new WorkflowError('Complete an investigation before preparing a proposal.');
    if (!incident.proposal) {
      incident.status = 'escalated';
      incident.ticket = { title: `Owner review: ${incident.title}`, owner: 'platform-oncall', checklist: incident.analysis.nextSteps, evidenceIds: incident.analysis.evidenceIds };
      this.record(id, 'ticket.prepared', 'Local escalation draft created. No external ticket opened.');
      return incident;
    }
    validateProposal(incident.proposal);
    const proposal = incident.proposal;
    incident.draft = { ...structuredClone(proposal), diff: diffFor(proposal), checks: [
      { label: 'Allowed path', passed: true },
      { label: 'Evidence linked', passed: proposal.evidenceIds.every(evidenceId => incident.evidence.some(entry => entry.id === evidenceId)) },
      { label: 'Secret scan (basic patterns)', passed: true },
      { label: 'Rollback notes', passed: Boolean(proposal.rollback) }
    ], ciStatus: 'Not run: exported proposal only' };
    incident.status = 'awaiting-review';
    this.record(id, 'proposal.prepared', `Local diff for ${proposal.path}. CI not run. Nothing pushed.`);
    return incident;
  }
  approve(id, phrase) {
    this.requireRunning();
    const incident = this.get(id);
    if (incident.status !== 'awaiting-review' || !incident.draft) throw new WorkflowError('No proposal is awaiting review.');
    if (phrase !== incident.draft.approvalPhrase) throw new WorkflowError('Review confirmation does not match.', 400);
    validateProposal(incident.draft);
    if (incident.draft.checks.some(check => !check.passed)) throw new WorkflowError('A proposal safety check failed.', 403);
    incident.status = 'approved';
    this.record(id, 'review.approved', 'Local operator accepted the demo proposal. This is not authenticated production approval; no merge or deployment occurred.');
    return incident;
  }
  verify(id) {
    this.requireRunning();
    const incident = this.get(id);
    if (incident.status !== 'approved') throw new WorkflowError('Human review is required before replaying recovery.');
    incident.verification = { source: 'Synthetic post-change fixture', simulated: true, before: incident.before, after: incident.after, unit: incident.unit, series: incident.recovery, conclusion: 'Recovery replay passed. No live deployment or real recovery was verified.' };
    incident.status = 'replay-complete';
    this.record(id, 'recovery.replayed', incident.verification.conclusion);
    return incident;
  }
  ingest({ scenario, eventId }) {
    this.requireRunning();
    if (typeof eventId !== 'string' || !/^[A-Za-z0-9._-]{1,100}$/.test(eventId)) throw new WorkflowError('A valid eventId is required.', 400);
    const incident = this.get(scenario);
    incident.ingestedEvents ??= [];
    if (incident.ingestedEvents.includes(eventId)) {
      incident.duplicateCount += 1;
      this.record(incident.id, 'alert.deduplicated', `Duplicate fixture event ${eventId} ignored.`);
      return { deduplicated: true, incidentId: incident.id };
    }
    incident.ingestedEvents.push(eventId);
    this.record(incident.id, 'alert.routed', `Fixture event ${eventId} mapped to ${incident.service}.`);
    return { deduplicated: false, incidentId: incident.id };
  }
}