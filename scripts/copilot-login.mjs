import { CopilotClient, RuntimeConnection } from '@microsoft/copilot-sdk';
import { execFileSync } from 'node:child_process';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';

const client = new CopilotClient({ mode: 'empty', runtime: RuntimeConnection.forSpawnedStdio({ baseDirectory: path.join(homedir(), '.copilot'), workingDirectory: tmpdir() }) });
let session;
let flowId;
try {
  await client.start();
  session = await client.createSession({ workingDirectory: tmpdir(), tools: { availableTools: [] }, permissions: { onRequest: () => ({ kind: 'reject' }) } });
  const providers = await session.rpc.authProviders.list();
  const provider = providers.find(entry => entry.label === 'GitHub.com' && entry.available);
  if (!provider) throw new Error('GitHub.com login is unavailable in this runtime.');
  const flow = await session.rpc.accounts.login.begin({ kind: provider.kind, method: 'web' });
  flowId = flow.flowId;
  let step = flow.step;
  while (true) {
    if (step.kind === 'open-url') {
      const url = new URL(step.url);
      if (url.protocol !== 'https:' || url.hostname !== 'github.com') throw new Error('Unexpected authorization host; sign in manually.');
      console.log('Complete GitHub authorization in your browser. Credentials are not printed.');
      execFileSync('/usr/bin/open', [url.href]);
    } else if (step.kind === 'completed') {
      if (step.result.status !== 'completed') throw new Error(`Login requires a user decision: ${step.result.status}. No automatic consent was given.`);
      const auth = await session.rpc.gitHubAuth.getStatus();
      console.log(JSON.stringify({ isAuthenticated: auth.isAuthenticated, statusMessage: auth.statusMessage }));
      break;
    } else if (!['awaiting', 'needs-interaction'].includes(step.kind)) {
      throw new Error(`Login stopped at ${step.kind}; complete sign-in manually.`);
    }
    step = await session.rpc.accounts.login.advance({ flowId });
  }
} finally {
  if (flowId) { try { await session.rpc.accounts.login.cancel({ flowId }); } catch {} }
  await client.stop();
}