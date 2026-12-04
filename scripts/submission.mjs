import { chromium, expect } from '@playwright/test';
import ffmpeg from 'ffmpeg-static';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile, readFile, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { siDatadog, siKubernetes, siArgo, siGithubcopilot } from 'simple-icons';

const root = fileURLToPath(new URL('../', import.meta.url));
const liveCopilot = process.argv.includes('--copilot');
const reuseClips = process.argv.includes('--reuse-clips');
if (reuseClips && !liveCopilot) throw new Error('Clip reuse requires --copilot and an existing verified recording.');
const output = path.join(root, liveCopilot ? 'artifacts/submission-copilot' : 'artifacts/submission');
const clips = path.join(output, 'clips');
const url = process.env.DEMO_URL ?? 'http://127.0.0.1:4175';
await mkdir(clips, { recursive: true });
if (!reuseClips) {
  const reset = await fetch(`${url}/api/reset`, { method: 'POST', headers: { 'x-signaldesk-client': 'local-ui', 'Content-Type': 'application/json' }, body: '{}' });
  if (!reset.ok) throw new Error(`Cannot reset local demo: ${reset.status}`);
}
const browser = await chromium.launch();
const scenes = [
  {
    title: 'SignalDesk', subtitle: 'Evidence-led incident decisions. Human-reviewed changes.',
    narration: 'Meet Signal Desk, an incident investigation workspace for on-call engineers. Instead of jumping from a monitoring alert straight to an automated change, we connect observations, uncertainty, a reviewable proposal, and a clear human decision. This is a working local hackathon prototype. The four scenarios use synthetic telemetry, and recovery is a replay. Nothing in this demonstration changes a real repository or cluster. You are watching recorded application interactions with synthetic narration and edited hold frames.',
    action: async page => { await expect(page.getByRole('button', { name: 'Investigate alert', exact: true })).toBeVisible(); }
  },
  {
    title: 'Start with evidence', subtitle: 'Monitor + release marker + workload health + redacted log',
    narration: 'Our first alert is an error-rate increase after a deployment. The monitor reports eighteen point four percent errors. A release marker identifies version two point eight point one, and the workload evidence shows readiness failures. Each observation has a stable evidence identifier. The log sample contains a deliberately fake bearer credential, which is redacted before analysis. These signals support a release-regression hypothesis. They do not, by themselves, establish a proven root cause or prove that a rollback is compatible with database changes.',
    action: async page => { await page.getByText('Application error sample', { exact: true }).scrollIntoViewIfNeeded(); }
  },
  {
    title: 'Citations, not certainty', subtitle: 'Replay by default; Azure analysis optional; Copilot reads through MCP',
    narration: 'Now we investigate. The default browser path is deterministic runbook replay, clearly labelled beneath the action. The assessment cites the supplied evidence and calls out uncertainty. Recommended steps include checking migration compatibility and verifying readiness after an approved rollout. A real, read-only M C P server also lets GitHub Copilot inspect the same synthetic fixtures in a separate chat. An optional Azure Open A I adapter can generate structured analysis. Neither integration gives a model deployment tools, and no live model call is being shown in this recording.',
    action: async page => { await page.getByRole('button', { name: 'Investigate alert', exact: true }).click(); await expect(page.getByText('Investigation complete', { exact: true })).toBeVisible(); await page.locator('.analysis-result').scrollIntoViewIfNeeded(); }
  },
  {
    title: 'Review is a code-enforced gate', subtitle: 'Allowlisted patch. CI still required. Explicit local confirmation.',
    narration: 'The proposal is a small image-tag change to the previous healthy release. Its file path is allowlisted, the evidence is linked, and rollback notes are present. Notice that C I has not run. This is a local draft, not a merge request. Opening review does not immediately accept the change. The reviewer must enter the exact incident-specific confirmation. More importantly, the backend also enforces state transitions. A model cannot skip investigation, choose an arbitrary file, or approve its own proposal through the analysis interface.',
    action: async page => { await page.getByRole('button', { name: 'Prepare proposal', exact: true }).click(); await page.getByRole('tabpanel').getByRole('button', { name: 'Review proposal' }).click(); await expect(page.getByRole('button', { name: 'Accept demo proposal' })).toBeDisabled(); await page.getByPlaceholder('Review confirmation').fill('APPROVE INC-1042'); }
  },
  {
    title: 'A replay, not a deployment', subtitle: 'Synthetic recovery plus exportable decision evidence',
    narration: 'We accept the local proposal and run the recovery replay. This loads seeded post-change observations. The error rate returns from eighteen point four percent to zero point two percent in the fixture. That demonstrates the review-to-verification workflow, not a measured production recovery. No merge, Argo synchronization, or cluster write has happened. The incident evidence can be exported for inspection. In a production version, real health checks, an observation window, and rollback criteria would determine whether to close the incident or escalate it.',
    action: async page => { await page.getByRole('tab', { name: /Proposal/ }).click(); await page.getByRole('tabpanel').getByRole('button', { name: 'Review proposal' }).click(); await page.getByPlaceholder('Review confirmation').fill('APPROVE INC-1042'); await page.getByRole('button', { name: 'Accept demo proposal' }).click(); await page.getByRole('button', { name: 'Run recovery replay' }).click(); await expect(page.getByText('Recovery replay complete', { exact: true })).toBeVisible(); await page.locator('.recovery-view').scrollIntoViewIfNeeded(); }
  },
  {
    title: 'Knowing when not to change', subtitle: 'Insufficient evidence becomes an owner ticket',
    narration: 'The second case is deliberately different. The autoscaler is healthy but already at its configured ceiling. C P U is one hundred eighteen percent of a small ten millicore request, not one hundred eighteen percent of the node. The backlog-age sample is zero. Increasing replicas merely to clear a warning would be an unsupported decision. Signal Desk instead prepares an owner ticket to inspect latency, throttling and resource sizing. The credential-expiry scenario follows the same principle: prepare a checklist for the authorized owner, never request or rotate secret material.',
    action: async page => { await page.getByRole('button', { name: /INC-1043.*Autoscaler/ }).click(); await page.getByRole('button', { name: 'Investigate alert', exact: true }).click(); await page.getByRole('button', { name: 'Prepare owner ticket', exact: true }).click(); await expect(page.getByRole('button', { name: 'Export ticket', exact: true })).toBeVisible(); await page.locator('.ticket-view').scrollIntoViewIfNeeded(); }
  },
  {
    title: 'Inspect the decision trail', subtitle: 'Local pause switch + hash-linked session audit',
    narration: 'The local pause switch stops new workflow actions, while external writes remain unavailable at all times. We can inspect the investigation, proposal, review and replay events in the audit view. Each entry links to the previous hash. This helps demonstrate a traceable decision sequence, but it is in-memory storage, not an authenticated or tamper-proof production audit system. Session reset and server restart clear it. Fifteen backend and protocol tests, plus three browser tests, cover key guards and the desktop and mobile workflows.',
    action: async page => { await page.getByRole('switch', { name: 'Workflow enabled' }).click(); await expect(page.getByText('Workflow paused. Investigation, proposal and review actions are blocked.')).toBeVisible(); await page.getByRole('switch', { name: 'Workflow enabled' }).click(); await page.getByRole('button', { name: 'Audit trail', exact: true }).click(); await expect(page.getByText('review.approved', { exact: true })).toBeVisible(); }
  },
  {
    title: 'A practical path to production', subtitle: 'Observe. Propose. Review. Then verify with real signals.',
    narration: 'The system map separates what is implemented from what is simulated. Today we have the incident workspace, guarded proposal workflow, real read-only M C P tools, optional Azure analysis adapter, and exportable evidence. Next come authenticated monitoring intake, least-privilege connectors, protected pull requests, authenticated reviewers and real post-change checks. We have not measured production time savings or financial impact. Our central idea is simple: use A I to help explain the evidence, keep change authority explicit, and make uncertainty visible before an engineer decides what happens next.',
    action: async page => { await page.getByRole('button', { name: 'System map', exact: true }).click(); await expect(page.getByRole('heading', { name: 'One workflow. Clear boundaries.' })).toBeVisible(); }
  }
];

async function investigateWithCopilot(page, incidentId) {
  await page.getByLabel('Analysis source').selectOption('copilot');
  await page.getByRole('button', { name: 'Investigate alert', exact: true }).click();
  await expect(page.getByText('Investigation complete', { exact: true })).toBeVisible({ timeout: 150000 });
  const state = await (await page.request.get(`${url}/api/state`)).json();
  const analysis = state.incidents.find(incident => incident.id === incidentId)?.analysis;
  if (analysis?.provider !== 'GitHub Copilot' || !analysis.provenance?.liveInference || !analysis.provenance.sessionId || !['read_incident_evidence', 'read_incident_runbook'].every(name => analysis.provenance.toolReads.includes(name))) throw new Error('Recording stopped: real Copilot inference and both tool reads are required.');
  await writeFile(path.join(output, `${incidentId}-copilot-result.json`), JSON.stringify({ incidentId, analysis }, null, 2));
  await expect(page.locator('.copilot-provenance')).toBeVisible();
  await page.locator('.copilot-provenance').scrollIntoViewIfNeeded();
}

if (liveCopilot) {
  scenes[0].narration = 'Meet Signal Desk, a Copilot-powered incident investigation workspace. The website calls the official Copilot S D K to investigate synthetic incidents using existing runbooks. We connect observations, uncertainty, a constrained proposal, and a clear human decision. This recording includes real Copilot model calls, not predefined analysis. Monitoring data and recovery remain synthetic, and nothing changes a real repository or cluster. The video uses synthetic narration, edited hold frames and accelerated interactions. Original browser clips and execution records are retained.';
  scenes[2] = {
    title: 'GitHub Copilot investigates', subtitle: 'Real inference. Existing runbook. Redacted evidence.',
    narration: 'We select GitHub Copilot and investigate. The backend creates a restricted Copilot session with only two read-only tools. Copilot reads the incident evidence and the existing runbook, then produces this assessment. The application rejects a result if either read is missing or citations reference unknown evidence. The execution panel shows the actual session identifier, completed tool reads and timestamp. The analysis is generated by Copilot; the evidence is synthetic. Proposed fixes still come from a fixed allowlist and require a human decision.',
    action: async page => investigateWithCopilot(page, 'INC-1042')
  };
  scenes[5].narration = 'We also ask Copilot to investigate the autoscaler scenario using its existing runbook. Here, the autoscaler is healthy but at its configured ceiling. C P U is measured against a small ten millicore request, not the whole node, and backlog age is zero. The workflow does not offer a blind replica increase. Instead, it produces an owner ticket with the next checks from the investigation. Copilot explains the evidence, while backend policy determines which changes are eligible. Knowing when more evidence is needed is part of the decision.';
  scenes[5].action = async page => {
    await page.getByRole('button', { name: /INC-1043.*Autoscaler/ }).click();
    await investigateWithCopilot(page, 'INC-1043');
    await page.getByRole('button', { name: 'Prepare owner ticket', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Export ticket', exact: true })).toBeVisible();
    await page.locator('.ticket-view').scrollIntoViewIfNeeded();
  };
  scenes[6].narration = 'The pause switch blocks new workflow actions, while external writes remain unavailable. The audit view records investigations, proposals, review and recovery replay. Copilot results also include session identifiers and completed tool reads in the evidence export. These are local execution records, not independent cryptographic proof. The hash-linked audit is held in memory and resets when the server restarts. Nineteen backend, A P I and protocol tests, plus three browser tests, cover key guards. This recording adds actual Copilot calls for both the release and capacity scenarios.';
  scenes[7].narration = 'Signal Desk now uses GitHub Copilot inside the application, not only to write its code. The S D K powers browser investigations using existing checklists and redacted fixture evidence. A separate read-only M C P server supports V S Code chat. The next steps are authenticated monitoring intake, least-privilege connectors, protected pull requests and real recovery checks. We have not measured production savings. Our central idea is to let Copilot explain evidence, keep change authority with the engineer, and make uncertainty visible before a change is approved.';
}

const logo = icon => `<svg width="28" height="28" viewBox="0 0 24 24" aria-label="${icon.title}"><path fill="#${icon.hex}" d="${icon.path}" /></svg>`;
try {
  for (const [index, scene] of (reuseClips ? [] : scenes.entries())) {
    const number = String(index + 1).padStart(2, '0');
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', recordVideo: { dir: clips, size: { width: 1440, height: 1000 } } });
    const captureStarted = Date.now();
    const page = await context.newPage();
    await page.goto(url);
    await expect(page.getByRole('heading', { name: 'From signal to a safer decision.' })).toBeVisible();
    await scene.action(page);
    await page.screenshot({ path: path.join(clips, `${number}.png`), animations: 'disabled' });
    const video = page.video();
    await context.close();
    await video.saveAs(path.join(clips, `${number}.webm`));
    const speed = liveCopilot ? Math.max(1, (Date.now() - captureStarted) / 10000) : 1;
    const speech = path.join(clips, `${number}.aiff`);
    execFileSync('/usr/bin/say', ['-v', 'Samantha', '-r', index === 7 ? '170' : '155', '-o', speech, scene.narration]);
    execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', path.join(clips, `${number}.webm`), '-loop', '1', '-i', path.join(clips, `${number}.png`), '-i', speech, '-filter_complex', `[0:v]setpts=(PTS-STARTPTS)/${speed},fps=24,setsar=1[clip];[1:v]fps=24,setsar=1,setpts=PTS-STARTPTS[hold];[clip][hold]concat=n=2:v=1:a=0,format=yuv420p[video]`, '-map', '[video]', '-map', '2:a', '-af', 'atempo=1.08,apad', '-t', '37.5', '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2', path.join(clips, `${number}.mp4`)]);
    console.log(`Recorded and narrated scene ${number}: ${scene.title}`);
  }
  if (!reuseClips) {
  await writeFile(path.join(clips, 'concat.txt'), scenes.map((scene, index) => `file '${String(index + 1).padStart(2, '0')}.mp4'`).join('\n'));
  execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(clips, 'concat.txt'), '-t', '300', '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', '-c:a', 'aac', '-movflags', '+faststart', path.join(output, 'SignalDesk-5-minute-demo.mp4')]);
  const state = await (await fetch(`${url}/api/export`)).text();
  await writeFile(path.join(output, 'SignalDesk-demo-evidence.json'), state);
  }
  if (liveCopilot) {
    for (const incidentId of ['INC-1042', 'INC-1043']) {
      const { analysis } = JSON.parse(await readFile(path.join(output, `${incidentId}-copilot-result.json`), 'utf8'));
      if (analysis?.provider !== 'GitHub Copilot' || !analysis.provenance?.liveInference || !analysis.provenance.sessionId || !['read_incident_evidence', 'read_incident_runbook'].every(name => analysis.provenance.toolReads.includes(name))) throw new Error(`Missing verified Copilot recording for ${incidentId}`);
    }
  }

  const image = async filename => `data:image/png;base64,${(await readFile(path.join(clips, filename))).toString('base64')}`;
  const slides = [];
  slides.push(`<section class="cover"><div class="eyebrow">HACKATHON PROTOTYPE / HUMAN-REVIEWED OPERATIONS</div><h1>SignalDesk<span>.</span></h1><p>Evidence-led incident decisions.<br>Human-reviewed changes.</p><img src="${await image('01.png')}" alt="SignalDesk incident workspace"><div class="cover-note">Working local prototype. Synthetic telemetry. No production writes.</div></section>`);
  slides.push(`<section><div class="eyebrow">01 / THE PROBLEM</div><h2>An alert is not a decision.</h2><div class="columns"><article><b>01</b><h3>Scattered evidence</h3><p>Monitoring, release history and workload state live in different systems.</p></article><article><b>02</b><h3>Uncertain diagnosis</h3><p>Correlation is easy to mistake for a proven cause.</p></article><article><b>03</b><h3>Change authority</h3><p>A plausible patch still needs review, CI and post-change verification.</p></article></div><div class="statement">Connect observations to a reviewable proposal, with uncertainty intact.</div></section>`);
  const stages = [['01', 'Evidence', 'Datadog / GKE / Argo', 'Synthetic fixtures'], ['02', 'Investigate', liveCopilot ? 'GitHub Copilot SDK' : 'Redacted observations', liveCopilot ? 'Evidence + existing runbook tools' : 'Runbook replay / optional Azure'], ['03', 'Propose', 'Fixed allowlisted patch', 'Or owner ticket'], ['04', 'Review', 'Exact confirmation', 'Backend state gate'], ['05', 'Verify', 'Synthetic recovery', 'No deployment']];
  const diagram = `<div style="display:flex;gap:15px;align-items:stretch;margin-top:60px">${stages.map(([number, title, detail, boundary], index) => `${index ? '<div style="align-self:center;color:#719784;font-size:27px">&#8594;</div>' : ''}<article style="flex:1;border-top:4px solid ${index === 3 ? '#bd684d' : '#17745e'};background:#ecf2ee;padding:22px 14px;min-width:0"><label>${number}</label><h3 style="font-size:23px">${title}</h3><p style="font-size:15px;color:#203b32;min-height:45px">${detail}</p><p style="font-size:13px;margin-top:20px;color:#64796e">${boundary}</p></article>`).join('')}</div><div style="display:flex;align-items:center;gap:20px;margin-top:25px;padding:20px 0;border-bottom:1px solid #c1d4c8"><div style="display:flex;gap:12px">${logo(siDatadog)}${logo(siKubernetes)}${logo(siArgo)}</div><p style="font-size:16px">Source identities only; no live cloud connectors.</p></div><div style="display:flex;align-items:center;gap:20px;margin-top:28px">${logo(siGithubcopilot)}<h3 style="margin:0;font-size:21px">Copilot via MCP</h3><p style="font-size:17px">Redacted fixtures &#8594; three read-only tools &#8594; cited chat assessment</p></div>`;
  slides.push(`<section><div class="eyebrow">02 / IMPLEMENTED ARCHITECTURE</div><h2>One workflow. Clear boundaries.</h2>${diagram}<div class="footnote">MCP is a separate process, not the browser's analyst. No shell, repository or cluster mutation tools.</div></section>`);
  slides.push(`<section><div class="eyebrow">03 / FOUR USE CASES</div><h2>The right outcome is not always a patch.</h2><div class="case-grid"><article><label>RELEASE REGRESSION</label><h3>Review a rollback</h3><p>Error spike + release marker + readiness failure. Check migration compatibility.</p></article><article><label>DEPENDENCY FINDING</label><h3>Validate a patch candidate</h3><p>Fictional advisory. Regenerate lockfile, run tests and rescan in a real workflow.</p></article><article><label>AUTOSCALER CEILING</label><h3>Escalate with evidence</h3><p>Small CPU request + healthy HPA + zero backlog. Do not blindly add replicas.</p></article><article><label>CREDENTIAL EXPIRY</label><h3>Route to the owner</h3><p>Prepare a renewal checklist. Never retrieve or rotate secret material.</p></article></div></section>`);
  slides.push(`<section><div class="eyebrow">04 / WORKING DEMONSTRATION</div><h2>Review before recovery.</h2><div class="screenshot-pair"><figure><img src="${await image('04.png')}" alt="Local review confirmation"><figcaption>Exact confirmation plus backend state guards</figcaption></figure><figure><img src="${await image('05.png')}" alt="Synthetic recovery result"><figcaption>Explicitly labelled recovery replay, not a deployment</figcaption></figure></div></section>`);
  slides.push(`<section><div class="eyebrow">05 / MICROSOFT + COPILOT</div><h2>Real interfaces. Honest claims.</h2><div class="columns two"><article><label>GITHUB COPILOT / VS CODE</label><h3>Read-only MCP</h3><p>List incidents. Read redacted evidence. Read the runbook.</p><p>Implemented and protocol-tested. A signed-in Copilot chat is a separate manual demo step.</p></article><article><label>AZURE OPENAI / OPTIONAL</label><h3>Structured analysis</h3><p>Redacted evidence in. Cited JSON analysis out. No tools or change authority.</p><p>Adapter and mocked tests implemented. Live credentials and deployment are not configured.</p></article></div><div class="footnote">Default browser analysis is deterministic replay. This is not the managed Azure SRE Agent product.</div></section>`);
  slides.push(`<section><div class="eyebrow">06 / VALIDATION + NEXT STEP</div><h2>Prove the workflow. Then connect it.</h2><div class="metrics"><div><strong>15</strong><p>Backend + API + MCP tests</p></div><div><strong>3</strong><p>End-to-end browser tests</p></div><div><strong>0</strong><p>Production writes</p></div></div><div class="statement">Next: authenticated intake, least-privilege connectors, protected PRs and real health checks.</div><div class="footnote">No measured production MTTR or financial savings. Local approval and audit are not production authentication or durable audit storage.</div></section>`);
  if (liveCopilot) {
    slides[5] = `<section><div class="eyebrow">05 / VERIFIED GITHUB COPILOT INTEGRATION</div><h2>Copilot inside the application.</h2><div class="columns two" style="margin-top:20px"><article><label>OFFICIAL COPILOT SDK</label><h3>Two restricted tools</h3><p>Read redacted incident evidence.<br>Read the existing runbook checklist.</p><p>Live model output, valid citations and successful tool reads are required. No replay fallback.</p></article><article><label>RECORDED EXECUTION</label><h3>Two live investigations</h3><p>Release regression: assessment and review steps.<br>Autoscaler ceiling: owner escalation.</p><p>Session IDs, tool reads and timestamps are exported. No token is included.</p></article></div><div class="footnote">Synthetic telemetry and recovery. Local draft proposals. Separate VS Code MCP integration is protocol-tested, not shown as a live chat.</div></section>`;
    slides[6] = `<section><div class="eyebrow">06 / VALIDATION + NEXT STEP</div><h2>Real inference. Bounded authority.</h2><div class="metrics"><div><strong>19</strong><p>Backend + API + MCP tests</p></div><div><strong>2</strong><p>Live Copilot investigations recorded</p></div><div><strong>0</strong><p>Production writes</p></div></div><div class="statement">Three browser tests cover workflow and responsive layouts. Next: live connectors and real recovery checks.</div><div class="footnote">No measured production MTTR or financial savings. The video uses synthetic narration, edited hold frames and accelerated interactions; original clips are retained.</div></section>`;
  }
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>SignalDesk | Hackathon Presentation</title><style>@page{size:13.333in 7.5in;margin:0}*{box-sizing:border-box}body{margin:0;font-family:'Helvetica Neue',sans-serif;color:#203b32;background:#e4ebe7}section{position:relative;width:1280px;height:720px;padding:50px 64px;background:#f8faf9;overflow:hidden;break-after:page}.eyebrow{font-size:13px;font-weight:700;color:#608377;margin-bottom:28px}h1,h2,h3,p{margin:0}h1{font-size:75px}h2{font-size:39px;font-weight:600;margin-bottom:38px}h3{font-size:24px;margin:17px 0}p{font-size:20px;line-height:1.5;color:#64796e}.cover{background:#142e29;color:white;padding:40px 54px}.cover h1 span{color:#9bd1b6}.cover p{color:#cadbd1;font-size:25px;margin-top:10px}.cover img{position:absolute;top:285px;left:54px;width:1172px;border:1px solid #719984}.cover-note{position:absolute;right:54px;top:175px;width:320px;color:#bacfc2;font-size:16px;line-height:1.5}.columns{display:grid;grid-template-columns:repeat(3,1fr);gap:40px;margin-top:72px}.columns article{border-top:2px solid #99b7a6;padding-top:24px}.columns b{font-size:27px;color:#bd684d}.columns.two{grid-template-columns:1fr 1fr;margin-top:50px;gap:70px}.columns.two p+p{margin-top:20px}.statement{font-size:24px;line-height:1.4;border-left:4px solid #17745e;padding:16px 24px;margin-top:48px;max-width:1050px;background:#eaf1ec}.screen{display:block;height:485px;max-width:100%;margin:auto;object-fit:contain}.footnote{position:absolute;bottom:25px;left:64px;right:64px;font-size:14px;color:#6c8074}.case-grid{display:grid;grid-template-columns:1fr 1fr;gap:35px 70px}.case-grid article{border-top:1px solid #c1d4c8;padding-top:22px}.case-grid p{font-size:19px}label{color:#9b6448;font-size:13px;font-weight:700}.screenshot-pair{display:flex;gap:25px;justify-content:center}.screenshot-pair figure{margin:0;width:49%;text-align:center}.screenshot-pair img{width:100%;height:415px;object-fit:contain}.screenshot-pair figcaption{font-size:16px;margin-top:12px;color:#61776a}.metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:45px;margin:55px 0}.metrics strong{font-size:83px;color:#17745e}.metrics p{font-size:19px}@media screen{section{margin:20px auto}}@media print{body{background:white}section{margin:0;width:13.333in;height:7.5in}}</style></head><body>${slides.join('')}</body></html>`;
  await writeFile(path.join(output, 'SignalDesk-presentation.html'), html);
  const deck = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await deck.setContent(html, { waitUntil: 'load' });
  await deck.pdf({ path: path.join(output, 'SignalDesk-presentation.pdf'), printBackground: true, preferCSSPageSize: true });
  await deck.locator('section').nth(2).screenshot({ path: path.join(output, 'SignalDesk-architecture.png') });
  await deck.close();
  await writeFile(path.join(output, 'narration.txt'), scenes.map((scene, index) => `${index + 1}. ${scene.title}\n${scene.narration}`).join('\n\n'));
  await copyFile(path.join(root, 'docs/submission.md'), path.join(output, 'SUBMISSION-CHECKLIST.md'));
  console.log(`Submission video, PDF slides, architecture image and evidence written to ${output}`);
} finally {
  await browser.close();
}