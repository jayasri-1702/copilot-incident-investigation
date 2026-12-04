import { execFileSync, spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpeg from 'ffmpeg-static';
import { chromium } from '@playwright/test';
import { siDatadog, siGithubcopilot, siArgo, siKubernetes, siGithub } from 'simple-icons';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'artifacts/corporate-demo');
const recorded = path.join(root, 'artifacts/submission-copilot');
await mkdir(output, { recursive: true });
const assets = path.join(output, 'assets');
await mkdir(assets, { recursive: true });
const title = 'Copilot-Powered Incident Investigation';
const shots = [
  { seconds: 12, chapter: 0, kind: 'intro', heading: 'From an alert\nto a clear decision.', label: 'COPILOT-POWERED INCIDENT INVESTIGATION', text: 'Hello everyone. Today, let us look at how GitHub Copilot can help engineers investigate incidents and make better-informed decisions, with a human in control.' },
  { seconds: 18, chapter: 0, kind: 'promise', heading: 'Evidence first.\nHuman review always.', label: 'THE PURPOSE', text: 'Our purpose is simple: bring evidence, troubleshooting guidance, and the next decision into one workflow. This is a working prototype with real Copilot inference. The monitoring inputs and recovery results are synthetic, and no production system is changed.' },
  { seconds: 15, chapter: 1, kind: 'problem', heading: "Today's problem statement", label: '01 / SCATTERED CONTEXT', text: "Today's problem statement is turning an alert into a safe decision. Engineers switch between monitoring dashboards, logs, deployment history, and runbooks, gathering context before they can investigate." },
  { seconds: 15, chapter: 1, kind: 'uncertainty', heading: 'A signal is not a diagnosis.', label: '02 / UNCERTAIN CAUSE', text: 'Errors after a deployment suggest a possible release problem, but timing alone does not prove the cause. Database changes might also make rollback unsafe. These unknowns must stay visible.' },
  { seconds: 15, chapter: 1, kind: 'boundary', heading: 'A recommendation\nis not permission.', label: '03 / CHANGE AUTHORITY', text: 'A recommendation still needs review. Reading evidence, proposing a change, and approving it are separate responsibilities. Copilot helps investigate; people remain responsible for changes.' },
  { seconds: 15, chapter: 2, kind: 'architecture', heading: 'The proposed production architecture', label: 'PROPOSED ARCHITECTURE / ROADMAP', text: 'This architecture shows the production vision. Monitoring raises an alert, a router creates an issue, and the agent reads repository instructions. Changes would pass through pull requests, checks, and human review.' },
  { seconds: 15, chapter: 2, kind: 'flow', heading: 'Read. Explain. Propose. Review.', label: 'ANIMATED WORKFLOW / PRODUCTION VISION', text: 'Datadog would supply observations. Argo would synchronize approved changes. Kubernetes would run workloads, and monitoring would verify recovery. These connectors remain future work.' },
  { seconds: 15, chapter: 2, kind: 'implemented', heading: 'What is working today?', label: 'IMPLEMENTED / SIMULATED / FUTURE', text: 'Today, the website calls the official Copilot S D K. Two restricted tools provide sample evidence and an existing runbook. The backend validates the response and enforces a local review gate.' },
  { seconds: 15, chapter: 3, kind: 'demo', heading: '01 / Open the incident', label: 'RECORDED APPLICATION / SYNTHETIC EVIDENCE', text: 'Start with the checkout incident in the alert inbox. The sample error rate rises from zero point two to eighteen point four percent after deployment. We investigate before choosing a change.', clip: '01', start: 0.35, end: 1.2, motion: 3, still: '01', crop: [240, 70, 1200, 850], notes: ['Open INC-1042', 'Inspect the error-rate increase', 'Treat the cause as unconfirmed'], target: [370, 520] },
  { seconds: 20, chapter: 3, kind: 'demo', heading: '02 / Select GitHub Copilot', label: 'CLICK GUIDE / ANALYSIS SOURCE + INVESTIGATE', text: 'Select GitHub Copilot in the analysis source menu, then click Investigate alert. This is an actual recorded Copilot call, not deterministic replay. Copilot reads the runbook and redacted evidence through two restricted tools. It cannot run shell commands or change infrastructure.', clip: '03', start: 0.18, end: 0.9, motion: 7, frame: 0.9, crop: [1155, 380, 245, 325], notes: ['Choose GitHub Copilot', 'Click Investigate alert', 'Two read-only tools only'], target: [1278, 427], target2: [1278, 653] },
  { seconds: 20, chapter: 3, kind: 'demo', heading: '03 / Inspect the assessment', label: 'ACTUAL COPILOT RESULT / MODEL WAIT COMPRESSED', text: 'The assessment cites evidence and distinguishes a likely explanation from uncertainty. Both tool reads are required, and unknown references are rejected. The execution panel shows the session identifier, completed reads, and timestamp. These are local records, not independent proof of correctness.', clip: '03', start: 0.9, end: 16.5, motion: 8, still: '03', crop: [1145, 330, 270, 530], stillCrop: [1145, 550, 270, 185], notes: ['Read the cited hypothesis', 'Check the next steps', 'Inspect both completed tool reads'], target: [1280, 657], targetAt: 10 },
  { seconds: 20, chapter: 3, kind: 'demo', heading: '04 / Review the local proposal', label: 'CLICK GUIDE / EXACT REVIEW CONFIRMATION', text: 'Review the allowed rollback proposal. The backend supplies this fixed candidate; Copilot cannot freely edit the repository. Enter the confirmation shown here. Migration compatibility and tests still need checking. This is local review, not production approval.', clip: '04', start: 0.2, end: 1.3, motion: 7, still: '04', crop: [440, 240, 560, 510], notes: ['Prepare proposal > Review proposal', 'Enter APPROVE INC-1042', 'Human decision, not model approval'], target: [715, 598] },
  { seconds: 20, chapter: 3, kind: 'demo', heading: '05 / Run the recovery replay', label: 'ACCEPT DEMO PROPOSAL > RUN RECOVERY REPLAY', text: 'Accept the demo proposal, then run the recovery replay. The seeded error rate returns to baseline. This demonstrates the workflow only: nothing was merged, deployed, or repaired in a real cluster. Production verification would require actual health checks and an observation window.', clip: '05', start: 0.2, end: 1.35, motion: 6, still: '05', crop: [480, 0, 650, 750], notes: ['Accept the local proposal', 'Run recovery replay', 'Seeded metrics, not live recovery'], target: [825, 130], targetAt: 8 },
  { seconds: 25, chapter: 3, kind: 'demo', heading: '06 / Escalate when evidence is insufficient', label: 'SECOND RECORDED COPILOT INVESTIGATION', text: 'The autoscaler is at its ceiling, but high CPU is relative to a small resource request. Sample backlog age is zero. That does not justify blindly adding replicas. Choose Prepare owner ticket after investigation. Backend policy offers escalation; Copilot supplies further checks. Sometimes better evidence is the right outcome.', clip: '06', start: 0.3, end: 15.9, motion: 11, still: '06', crop: [480, 0, 935, 925], notes: ['Open INC-1043 and investigate', 'Choose Prepare owner ticket', 'Check latency, throttling and sizing'], target: [1270, 550], targetUntil: 5 },
  { seconds: 12, chapter: 4, kind: 'benefits', heading: 'Less context switching.\nClearer decisions.', label: 'EXPECTED VALUE / NOT MEASURED IMPACT', text: 'The expected value is less context switching, consistent investigation checklists, and clearer handovers. Engineers can inspect the evidence before deciding what to do.' },
  { seconds: 16, chapter: 4, kind: 'savings', heading: 'Time and cost savings: an illustrative model', label: 'SAVINGS MODEL / ASSUMPTIONS, NOT RESULTS', text: 'This slide models potential benefits, not measured results. Its base case estimates about five hundred seventy-two hours annually, and twenty-six thousand dollars in net value, using assumed workloads, time reductions, and costs.' },
  { seconds: 12, chapter: 4, kind: 'measure', heading: 'Measure first.\nThen claim the benefit.', label: 'PILOT VALIDATION PLAN', text: 'Staff capacity is not guaranteed cash savings. A pilot must measure investigation time, review effort, decision quality, and operating costs.' },
  { seconds: 10, chapter: 5, kind: 'proof', heading: 'Real inference.\nExplicit boundaries.', label: 'THE OUTCOME', text: 'Real Copilot investigation, with human-reviewed proposals. Live connectors and actual recovery checks are the next steps.' },
  { seconds: 10, chapter: 5, kind: 'thanks', heading: 'Thank you.', label: 'COPILOT-POWERED INCIDENT INVESTIGATION', text: 'Thank you for watching. Understand the evidence, make uncertainty visible, and keep people responsible for changes.' }
];
if (shots.reduce((total, shot) => total + shot.seconds, 0) !== 300) throw new Error('Storyboard must be exactly 300 seconds.');
const chapters = ['Introduction', 'Problem statement', 'Proposed solution', 'Working demonstration', 'Benefits and impact', 'Conclusion'];
const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const svgLogo = icon => `<svg viewBox="0 0 24 24" width="64" height="64"><path fill="#${icon.hex}" d="${icon.path}"/></svg>`;
const logos = { Datadog: siDatadog, Copilot: siGithubcopilot, Repository: siGithub, 'Argo CD': siArgo, GKE: siKubernetes };

const css = `@font-face{font-family:Plex;src:url('file://${root}node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2')}@font-face{font-family:Plex;src:url('file://${root}node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff2');font-weight:600}*{box-sizing:border-box}body{margin:0;width:1920px;height:1080px;overflow:hidden;font-family:Plex,'Helvetica Neue',sans-serif;color:#10243e;background:#f5f8fc;letter-spacing:0}header{height:82px;padding:24px 70px;background:white;border-bottom:1px solid #d5e0ef;display:flex;justify-content:space-between;font-size:23px;font-weight:600}.brand{color:#1768d4}.chapter{color:#516884;font-size:21px}main{padding:42px 80px;height:850px;position:relative;background:radial-gradient(at 95% 0%,#dceaff,transparent 58%)}.eyebrow{font-size:20px;font-weight:600;color:#1768d4;margin-bottom:16px;text-transform:uppercase}h1{font-size:64px;line-height:1.13;font-weight:600;white-space:pre-line;margin:0 0 28px}h2{font-size:34px;margin:0 0 18px;font-weight:600}p{font-size:27px;line-height:1.5;color:#516884;margin:0}small{font-size:18px;color:#516884}.hero{background:linear-gradient(90deg,rgba(8,27,51,.93),rgba(8,27,51,.3)),url('file://${output}/server-room.jpg') center/cover;color:white;display:flex;flex-direction:column;justify-content:center}.hero h1{font-size:88px;max-width:1180px}.hero p{color:#d8e8ff;font-size:32px}.hero .eyebrow{color:#92c3ff}.hero small{color:#b9cee8;position:absolute;bottom:40px}.flow{display:flex;align-items:center;gap:24px;margin-top:100px}.node{flex:1;background:white;border-top:5px solid #2376e8;padding:30px 24px;min-height:255px}.node h2{margin-top:22px;font-size:29px}.node p{font-size:22px}.arrow{font-size:38px;color:#75a5e5}.band{margin-top:45px;padding:24px 28px;border-left:5px solid #1e6bdf;background:#e4edfa;font-size:27px}.three{display:grid;grid-template-columns:repeat(3,1fr);gap:38px;margin-top:65px}.item{border-top:3px solid #79a8ed;padding:30px 0}.item b{font-size:52px;font-weight:600;color:#216bce;display:block;margin-bottom:20px}.item p{font-size:27px}.status{font-size:18px;font-weight:600;display:inline-block;padding:8px 13px;background:#dcecff;color:#145cbf;margin-bottom:26px}.warning{background:#fff0d6;color:#80520e}.step{display:flex;align-items:center;gap:24px;margin:28px 0;font-size:26px;line-height:1.3}.step b{width:46px;height:46px;flex-shrink:0;border-radius:50%;display:grid;place-items:center;background:#196ee7;color:white;font-size:23px}.demo main{padding-top:25px}.demo h1{font-size:44px;margin-bottom:0}.demo .eyebrow{font-size:17px;margin-bottom:8px}.demo-info{position:absolute;top:230px;left:80px;width:505px}.demo-info p{font-size:25px}.demo-foot{font-size:20px!important;margin-top:50px!important;color:#6b7b91!important}.video-matte{position:absolute;left:640px;top:143px;width:1200px;height:725px;background:#e7edf5;border:1px solid #b8cce6}.bottom{height:148px;background:#0d2441;color:white;padding:13px 70px}.timeline{display:flex;gap:8px}.timeline span{height:4px;flex:1;background:#38506d}.timeline span.active{background:#68b8ff}.bottom .info{display:flex;justify-content:space-between;margin-top:15px;color:#a8c4e6;font-size:16px}.arch{display:grid;grid-template-columns:300px 1fr 300px;gap:24px;font-size:20px;margin-top:22px}.arch-box{border:2px solid #75a5e5;background:white;padding:18px;margin-bottom:20px}.arch-box h2{font-size:23px;margin-bottom:10px}.arch-box ul{margin:0;padding-left:22px;line-height:1.6;font-size:20px}.repo{border:2px solid #29456b;padding:20px;background:white}.repo h2{font-size:24px}.context{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.context div{background:#e8effb;padding:14px;font-size:17px;line-height:1.5;min-height:135px}.agent{background:#176ada;color:white;padding:22px;margin:20px 0;text-align:center}.agent h2{margin:0 0 10px}.agent p{font-size:20px;color:white}.repo-bottom{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.repo-bottom div{border:1px solid #6386b2;padding:14px;font-size:19px;min-height:105px}.identity{margin-top:20px;background:#fff0d6;padding:14px;font-size:18px}.slide main h1{font-size:42px;margin-bottom:10px}.slide main{padding:28px 60px}.slide .eyebrow{font-size:18px}.slide-note{font-size:21px;margin-top:15px;color:#7a4e06;background:#fff0d6;padding:14px}.metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:26px;margin:25px 0}.metric{padding:25px;background:#1b6ee4;color:white;border-radius:6px}.metric:nth-child(2){background:#008f98}.metric:nth-child(3){background:#168648}.metric:nth-child(4){background:#c66c12}.metric strong{font-size:39px;display:block}.metric p{font-size:19px;color:white;margin-top:6px}.tables{display:grid;grid-template-columns:1.3fr 1fr;gap:45px}table{border-collapse:collapse;width:100%;font-size:22px}th{text-align:left;background:#102b4d;color:white;padding:15px}td{padding:13px;border-bottom:2px solid white;background:#edf2f8}tr:last-child td{background:#d7e7fb;font-weight:600}.assumptions{background:#fff6e8;border:1px solid #e6b876;padding:18px;margin-top:25px;font-size:20px;line-height:1.45}.comparison{display:grid;grid-template-columns:1fr 1fr;gap:60px;margin-top:55px}.comparison article{border-top:4px solid #2177e9;padding-top:24px}.comparison ul{font-size:28px;line-height:1.9;padding-left:30px}.chart{margin-top:38px;height:300px;background:white;position:relative;border-bottom:2px solid #9db5d3;display:flex;align-items:flex-end;gap:12px;padding:20px 28px 0}.chart span{flex:1;background:#287be3;border-radius:3px 3px 0 0}.question{font-size:95px;font-weight:600;color:#2277df}.thanks h1{font-size:120px}.thanks h2{font-size:41px;margin-top:25px}.thanks p{font-size:30px;margin-top:20px}.thanks{display:flex;flex-direction:column;justify-content:center;background:linear-gradient(120deg,#eef5ff,#fff 55%,#d8e9ff)}.tab-windows{display:flex;gap:25px;margin-top:55px}.window{flex:1;background:white;border:1px solid #c1d2e8;box-shadow:0 15px 40px #183e6b0d}.window-top{background:#e2ebf8;padding:18px;font-size:24px;font-weight:600}.window-body{padding:24px;height:280px}.log{font:20px/2 'Courier New',monospace;color:#506986}.red{color:#bd4a33}.sticker{display:inline-block;font-size:24px;padding:12px 20px;background:#fff0d6;color:#80520e}`;

function architectureMarkup() {
  return `<div class="arch"><div><div class="arch-box"><h2>DATADOG</h2><ul><li>Synthetics: certificate expiry</li><li>SLO fast-burn monitors</li><li>Logs / APM / traces</li><li>Security: CVE findings</li><li>Confirms recovery</li></ul></div><div class="arch-box"><h2>ALERT ROUTER</h2><ul><li>Cloud Run webhook</li><li>Dedupe + noise filter</li><li>Service to repo mapping</li><li>Creates an issue</li></ul></div></div><div class="repo"><h2>GIT REPO / Agent context versioned next to code</h2><div class="context"><div><b>AGENTS.md</b><br>Guardrails<br>Protected paths<br>Repo map</div><div><b>Copilot instructions</b><br>Triage method<br>Conventions<br>Output format</div><div><b>.github/agents/</b><br>Triage<br>CVE fix<br>Rotation checklist</div><div><b>docs/runbooks/</b><br>Per alert class<br>Cert / secret / CVE<br>Rollback steps</div></div><div class="agent"><h2>GitHub Copilot agent / proposed SRE workflow</h2><p>Load context > Read evidence > Triage > Draft PR or owner ticket</p></div><div class="repo-bottom"><div><b>Issue / ticket</b><br>Incident context<br>Linked evidence</div><div><b>Pull request</b><br>Fix + evidence<br>Rollback plan</div><div><b>CI checks</b><br>Tests + policy<br>Security scan</div></div><div class="identity"><b>AGENT RUNNER IDENTITY</b><br>Least-privilege reads. No direct kubectl apply. Redacted logs.</div></div><div><div class="arch-box"><h2>ARGO CD</h2><ul><li>Watches GitOps repo</li><li>Syncs approved merge</li><li>Health + diff: read-only</li></ul></div><div class="arch-box"><h2>GKE</h2><ul><li>Workloads + events</li><li>KEDA scaling</li><li>Secrets / ESO</li><li>Kyverno guardrails</li></ul></div><div class="arch-box"><h2>READ-ONLY TOOLS</h2><ul><li>Datadog MCP</li><li>GKE viewer</li><li>Argo CD API</li></ul></div></div></div><div class="slide-note">PROPOSED PRODUCTION ARCHITECTURE / Live cloud connectors, PR creation and deployment are not implemented in this demo.</div>`;
}

function savingsMarkup() {
  return `<div class="metrics"><div class="metric"><strong>~572 h / year</strong><p>Illustrative capacity released</p></div><div class="metric"><strong>22 > 11 h / week</strong><p>Assumed hands-on workload</p></div><div class="metric"><strong>~$26k / year</strong><p>Modelled net staff-time value</p></div><div class="metric"><strong>~7 months</strong><p>Illustrative payback</p></div></div><div class="tables"><table><tr><th>Activity</th><th>Items / yr</th><th>Manual h</th><th>Agent h</th><th>Saved h</th></tr><tr><td>Alert triage</td><td>3,650</td><td>912</td><td>487</td><td>426</td></tr><tr><td>Incidents</td><td>18</td><td>72</td><td>45</td><td>27</td></tr><tr><td>CVE triage / fixes</td><td>156</td><td>156</td><td>52</td><td>104</td></tr><tr><td>Credential rotations</td><td>8</td><td>21</td><td>6</td><td>15</td></tr><tr><td>Total (rounded)</td><td></td><td>1,162</td><td>590</td><td>572</td></tr></table><table><tr><th>Scenario</th><th>Saved h / yr</th><th>Net $ / yr</th><th>Payback</th></tr><tr><td>Conservative</td><td>351</td><td>$13k</td><td>15 mo</td></tr><tr><td>Optimistic</td><td>716</td><td>$35k</td><td>5 mo</td></tr><tr><td>Base</td><td>572</td><td>$26k</td><td>7 mo</td></tr></table></div><div class="assumptions"><b>ASSUMPTIONS FROM YOUR SLIDE / REPLACE WITH PILOT MEASUREMENTS</b><br>10 alerts/day; triage 15 to 8 minutes in the base case. 18 incidents/year. 156 actionable CVEs/year. 8 rotations/year.<br>$60/hour staff-time valuation; $700/month tooling; approximately $16k build cost. Rounded figures are illustrative.</div><div class="slide-note">NOT MEASURED RESULTS / No production savings have been demonstrated. Capacity value is not guaranteed cash savings; rotation is not implemented.</div>`;
}

function bodyMarkup(shot) {
  if (shot.kind === 'intro') return `<p>A working prototype with GitHub Copilot</p><small>Illustrative technology imagery / Recorded app workflow / No production changes</small>`;
  if (shot.kind === 'promise') return `<div class="flow">${['Evidence','Copilot','Human review'].map((name,index)=>`${index?'<span class="arrow">&#8594;</span>':''}<div class="node">${index===1?svgLogo(siGithubcopilot):`<span class="question">0${index+1}</span>`}<h2>${name}</h2><p>${['Redacted sample observations','Real SDK-generated assessment','Local, explicit decision'][index]}</p></div>`).join('')}</div><div class="band">Real inference. Synthetic telemetry. No external writes.</div>`;
  if (shot.kind === 'problem') return `<p>One incident. Several sources. A human connecting the dots.</p><div class="tab-windows"><div class="window"><div class="window-top">Monitoring alert</div><div class="window-body"><span class="sticker">Error rate increased</span><div class="chart" style="height:150px">${[8,9,10,11,30,65,90].map(height=>`<span style="height:${height}%"></span>`).join('')}</div></div></div><div class="window"><div class="window-top">Application logs</div><div class="window-body log">14:32 request failed<br><span class="red">database pool exhausted</span><br>release: 2.8.1<br>authorization: [REDACTED]</div></div><div class="window"><div class="window-top">Release + runbook</div><div class="window-body"><h2>What changed?</h2><p>Review the release.<br>Check database changes.<br>Find the service owner.</p></div></div></div><div class="band">The challenge: turn scattered observations into a justified next step.</div>`;
  if (shot.kind === 'uncertainty') return `<div class="comparison"><article><span class="status">OBSERVATIONS / SAMPLE SCENARIO</span><h2>Errors rise after a release</h2><p>Deployment marker<br>Readiness failures<br>Database-pool exhaustion</p><div class="chart" style="height:200px">${[7,7,9,8,10,30,65,90,90,90].map(height=>`<span style="height:${height}%"></span>`).join('')}</div></article><article><span class="status warning">HYPOTHESIS / NOT PROVEN CAUSE</span><h2>Is the release responsible?</h2><p>Application regression?<br>Pool configuration?<br>Database migration incompatibility?</p><div class="band">Correlation needs investigation.</div></article></div>`;
  if (shot.kind === 'boundary') return `<div class="three"><div class="item"><b>01</b><h2>Observe</h2><p>Read bounded evidence.<br>Keep secrets out.</p></div><div class="item"><b>02</b><h2>Recommend</h2><p>Explain uncertainty.<br>Link the evidence.</p></div><div class="item"><b>03</b><h2>Authorize</h2><p>A human reviews.<br>Policy controls the action.</p></div></div><div class="band">No shell tools. No autonomous approval. No production writes.</div>`;
  if (shot.kind === 'architecture') return architectureMarkup();
  if (shot.kind === 'flow') return `<div class="flow">${Object.entries(logos).map(([name,icon],index)=>`${index?'<span class="arrow">&#8594;</span>':''}<div class="node">${svgLogo(icon)}<h2>${name}</h2><p>${['Detect','Investigate','Propose + review','Sync approved change','Verify health'][index]}</p></div>`).join('')}</div><div class="band">PR checks + human approval before a future deployment.</div><p style="margin-top:35px">Production vision only. The prototype does not connect to Datadog, repository APIs, Argo CD or GKE.</p>`;
  if (shot.kind === 'implemented') return `<div class="comparison"><article><span class="status">WORKING PROTOTYPE</span><ul><li>GitHub Copilot SDK inference</li><li>Evidence + existing-runbook tools</li><li>Citation and response validation</li><li>Local proposals and review gates</li></ul></article><article><span class="status warning">SIMULATED OR FUTURE</span><ul><li>Synthetic monitoring observations</li><li>Seeded recovery replay</li><li>No repository PR or deployment</li><li>Live connectors remain future work</li></ul></article></div>`;
  if (shot.kind === 'demo') return `<div class="demo-info"><span class="status">STEP-BY-STEP CLICK GUIDE</span>${shot.notes.map((note,index)=>`<div class="step"><b>${index+1}</b><span>${escape(note)}</span></div>`).join('')}<p class="demo-foot">Actual recorded application footage.<br>Reframed and time-adjusted.<br>Evidence and recovery are synthetic.</p></div><div class="video-matte"></div>`;
  if (shot.kind === 'benefits') return `<div class="three"><div class="item"><b>01</b><h2>One evidence trail</h2><p>Observations and citations in one investigation.</p></div><div class="item"><b>02</b><h2>Consistent checks</h2><p>Existing runbooks guide the assessment.</p></div><div class="item"><b>03</b><h2>Clear handover</h2><p>Reviewable next steps, or an owner ticket.</p></div></div><div class="band">Expected benefits to validate in a pilot, not measured production outcomes.</div>`;
  if (shot.kind === 'savings') return savingsMarkup();
  if (shot.kind === 'measure') return `<div class="three"><div class="item"><b>Time</b><h2>Investigation + review</h2><p>Compare a baseline workflow with assisted cases.</p></div><div class="item"><b>Quality</b><h2>Decision correctness</h2><p>Track false hypotheses and unnecessary changes.</p></div><div class="item"><b>Cost</b><h2>Actual operating spend</h2><p>Include model usage, tooling and maintenance.</p></div></div><div class="band">Staff capacity released is not automatically cash saved.</div>`;
  if (shot.kind === 'proof') return `<div class="metrics" style="grid-template-columns:repeat(3,1fr);margin-top:70px"><div class="metric"><strong>19</strong><p>Backend, API and MCP tests passing</p></div><div class="metric"><strong>2</strong><p>Actual Copilot investigations recorded</p></div><div class="metric"><strong>0</strong><p>Production writes</p></div></div><div class="band">Also validated: three browser tests and the production build.</div>`;
  return `<h2>${title}</h2><p>Understand the evidence. Review the decision.<br>Keep people responsible for changes.</p><div class="band" style="max-width:1200px">GitHub Copilot SDK / Read-only evidence / Human-reviewed workflow</div>`;
}

function shotHtml(shot) {
  const slide = ['architecture','savings'].includes(shot.kind);
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>${css}.slide .metrics{margin:18px 0}.slide .metric{padding:20px}.slide td{padding:10px 13px}.slide .assumptions{margin-top:18px;padding:14px}.slide .slide-note{font-size:19px}.video-matte{height:690px}</style></head><body class="${shot.kind==='demo'?'demo':slide?'slide':''}"><header><span class="brand">COPILOT / INCIDENT INVESTIGATION</span><span class="chapter">${String(shot.chapter+1).padStart(2,'0')} / ${chapters[shot.chapter]}</span></header><main class="${shot.kind==='intro'?'hero':shot.kind==='thanks'?'thanks':''}"><div class="eyebrow">${escape(shot.label)}</div><h1>${escape(shot.heading)}</h1>${bodyMarkup(shot)}</main><footer class="bottom"><div class="timeline">${chapters.map((chapter,index)=>`<span class="${index<=shot.chapter?'active':''}"></span>`).join('')}</div><div class="info"><span>${shot.kind==='demo'?'Recorded Copilot inference / Synthetic evidence':'Working prototype / No production writes'}</span><span>${chapters[shot.chapter]} / 05:00 presentation</span></div></footer></body></html>`;
}

const speechProgram = `import asyncio, json, sys, edge_tts
async def main():
    text, audio_path, timing_path = sys.argv[1:]
    speech = edge_tts.Communicate(text, 'en-US-AriaNeural', rate='-2%', boundary='WordBoundary')
    words = []
    with open(audio_path, 'wb') as audio:
        async for part in speech.stream():
            if part['type'] == 'audio': audio.write(part['data'])
            elif part['type'] == 'WordBoundary': words.append({'text':part['text'],'start':part['offset']/10000000,'duration':part['duration']/10000000})
    with open(timing_path, 'w') as timing: json.dump(words, timing)
asyncio.run(main())`;

function timestamp(seconds, srt = false) {
  const ticks = Math.round(seconds * (srt ? 1000 : 100));
  const fraction = ticks % (srt ? 1000 : 100);
  const whole = Math.floor(ticks / (srt ? 1000 : 100));
  return `${String(Math.floor(whole / 3600)).padStart(srt ? 2 : 1,'0')}:${String(Math.floor(whole / 60) % 60).padStart(2,'0')}:${String(whole % 60).padStart(2,'0')}${srt?',':'.'}${String(fraction).padStart(srt?3:2,'0')}`;
}

async function exists(filename) {
  try { await access(filename); return true; } catch { return false; }
}

async function build() {
  const prepareOnly = process.argv.includes('--prepare');
  const previewOnly = process.argv.includes('--preview');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const report = [];
  const timingIssues = [];
  try {
    for (const [index, shot] of shots.entries()) {
      const name = String(index+1).padStart(2,'0');
      const htmlPath = path.join(assets, `${name}.html`);
      await writeFile(htmlPath, shotHtml(shot));
      await page.goto(`file://${htmlPath}`);
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(() => [...document.querySelectorAll('h1,h2,.step,.slide-note,.assumptions')].some(element => element.scrollWidth > element.clientWidth+2));
      if (overflow) throw new Error(`Text overflow in shot ${name}`);
      await page.screenshot({path:path.join(assets,`${name}.png`)});
      shot.layers=[];
      if (['promise','problem','boundary','flow','implemented','benefits','measure'].includes(shot.kind)) {
        const elements=page.locator('.node,.window,.item,.comparison article');
        for(let layerIndex=0;layerIndex<await elements.count();layerIndex++) {
          const element=elements.nth(layerIndex);
          const bounds=await element.boundingBox();
          const filename=path.join(assets,`${name}-layer-${layerIndex}.png`);
          await element.screenshot({path:filename});
          shot.layers.push({filename,...bounds});
        }
        await elements.evaluateAll(elements=>elements.forEach(element=>element.style.visibility='hidden'));
        await page.screenshot({path:path.join(assets,`${name}-background.png`)});
      }
      report.push({name,seconds:shot.seconds,chapter:chapters[shot.chapter],text:shot.text});
      if (prepareOnly) continue;
      const mp3 = path.join(assets,`${name}.mp3`);
      const sourceText=path.join(assets,`${name}-speech.txt`);
      if (!await exists(mp3) || !await exists(path.join(assets,`${name}-words.json`)) || !await exists(sourceText) || await readFile(sourceText,'utf8')!==shot.text) {
        execFileSync('python3',['-c',speechProgram,shot.text,mp3,path.join(assets,`${name}-words.json`)],{env:{...process.env,PYTHONPATH:'/tmp/copilot-demo-voice'},stdio:['ignore','pipe','pipe']});
        await writeFile(sourceText,shot.text);
      }
      const speechSeconds = duration(mp3);
      shot.tempo = Math.max(1,speechSeconds/(shot.seconds-1));
      if (shot.tempo > 1.13) timingIssues.push(`Shot ${name}: ${speechSeconds}s for ${shot.seconds}s`);
      console.log(`Prepared ${name}: ${shot.seconds}s scene / ${speechSeconds}s natural narration`);
    }
    await writeFile(path.join(output,'storyboard.json'),JSON.stringify(report,null,2));
  } finally { await browser.close(); }
  if(timingIssues.length) throw new Error(`Narration needs shortening: ${timingIssues.join('; ')}`);
  if (prepareOnly || process.argv.includes('--voice-only')) return;

  let elapsed = 0;
  const cues = [];
  for (const [index, shot] of shots.entries()) {
    const name=String(index+1).padStart(2,'0');
    const words=JSON.parse(await readFile(path.join(assets,`${name}-words.json`),'utf8'));
    let textCursor=0;
    for(const word of words) {
      const position=shot.text.toLowerCase().indexOf(word.text.toLowerCase(),textCursor);
      if(position>=0) {
        textCursor=position+word.text.length;
        const punctuation=shot.text.slice(textCursor).match(/^[.,;:!?]+/);
        if(punctuation) { word.text+=punctuation[0]; textCursor+=punctuation[0].length; }
      }
    }
    let group=[];
    for(const [wordIndex,word] of words.entries()) {
      group.push(word);
      if(group.length>=8 || /[.!?]$/.test(word.text) || wordIndex===words.length-1) {
        const first=group[0];
        cues.push({start:elapsed+0.5+first.start/shot.tempo,end:Math.min(elapsed+shot.seconds-0.25,elapsed+0.5+(word.start+word.duration)/shot.tempo+0.12),text:group.map(item=>item.text).join(' ')});
        group=[];
      }
    }
    elapsed+=shot.seconds;
  }
  for(let index=0;index<cues.length-1;index++) cues[index].end=Math.min(cues[index].end,cues[index+1].start-0.02);
  if(cues.some(cue=>cue.end<=cue.start)) throw new Error('Invalid subtitle timing.');
  const assHeader=`[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\nWrapStyle: 0\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Default,IBM Plex Sans,34,&H00FFFFFF,&H00FFFFFF,&H00412B0D,&H00412B0D,0,0,0,0,100,100,0,0,3,7,0,2,130,130,30,1\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n`;
  await writeFile(path.join(output,'subtitles.ass'),assHeader+cues.map(cue=>`Dialogue: 0,${timestamp(cue.start)},${timestamp(cue.end)},Default,,0,0,0,,${cue.text}`).join('\n'));
  await writeFile(path.join(output,'Copilot-Incident-Investigation.srt'),cues.map((cue,index)=>`${index+1}\n${timestamp(cue.start,true)} --> ${timestamp(cue.end,true)}\n${cue.text}\n`).join('\n'));
  await writeFile(path.join(output,'narration.txt'),report.map(item=>`${item.name}. ${item.chapter}\n${item.text}`).join('\n\n'));

  for (const [index, shot] of shots.entries()) {
    if(previewOnly && ![0,5,9,11,15,18].includes(index)) continue;
    const name=String(index+1).padStart(2,'0');
    const scenePath=path.join(assets,`${name}.mp4`);
    const rerender=(process.argv.find(argument=>argument.startsWith('--rerender='))??'').slice('--rerender='.length).split(',');
    if(process.argv.includes('--resume') && !rerender.includes(name) && await exists(scenePath)) continue;
    const args=['-hide_banner','-loglevel','error','-y','-loop','1','-framerate','30','-i',path.join(assets,`${name}${shot.layers.length?'-background':''}.png`),'-i',path.join(assets,`${name}.mp3`)];
    let filter='';
    let visual='base';
    if(shot.clip) {
      args.push('-ss',String(shot.start),'-t',String(shot.end-shot.start),'-i',path.join(recorded,'clips',`${shot.clip}.webm`));
      let still=path.join(recorded,'clips',`${shot.still??shot.clip}.png`);
      if(shot.frame!==undefined) {
        still=path.join(assets,`${name}-hold.png`);
        execFileSync(ffmpeg,['-hide_banner','-loglevel','error','-y','-ss',String(shot.frame),'-i',path.join(recorded,'clips',`${shot.clip}.webm`),'-frames:v','1',still]);
      }
      args.push('-loop','1','-framerate','30','-i',still);
      const [cropX,cropY,cropWidth,cropHeight]=shot.stillCrop??shot.crop;
      const scale=Math.min(1180/cropWidth,670/cropHeight);
      const width=Math.round(cropWidth*scale/2)*2;
      const height=Math.round(cropHeight*scale/2)*2;
      const left=Math.round(640+(1200-width)/2);
      const top=Math.round(225+(690-height)/2);
      shot.position={left,top,width,height,scale};
      const resize=`crop=${cropWidth}:${cropHeight}:${cropX}:${cropY},scale=${width}:${height},setsar=1,format=yuv420p`;
      const actionResize=shot.stillCrop?`crop=${shot.crop[2]}:${shot.crop[3]}:${shot.crop[0]}:${shot.crop[1]},scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=0xe7edf5,setsar=1,format=yuv420p`:resize;
      filter+=`[0:v]setpts=PTS-STARTPTS[background];[2:v]setpts=(PTS-STARTPTS)*${shot.motion/(shot.end-shot.start)},fps=30,${actionResize}[action];[3:v]${resize},setpts=PTS-STARTPTS[hold];[action][hold]concat=n=2:v=1:a=0[footage];[background][footage]overlay=${left}:${top}:shortest=1[base];`;
      if(shot.target && shot.clip!=='06') {
        const [targetX,targetY]=shot.target;
        const markerX=left+(targetX-cropX)*scale;
        const markerY=top+(targetY+(shot.stillCrop?10:0)-cropY)*scale;
        const font='/System/Library/Fonts/Supplemental/Arial.ttf';
        const boxWidth=(shot.clip==='04'?425:shot.targetAt?230:220)*scale;
        const boxHeight=(shot.stillCrop?60:shot.clip==='04'?47:38)*scale;
        const label=shot.clip==='04'?'ENTER CONFIRMATION':shot.targetAt?'INSPECT RESULT':'SELECT HERE';
        const labelOverlay=shot.stillCrop?'':`,drawtext=fontfile='${font}':text='${label}':fontcolor=white:fontsize=18:box=1:boxcolor=0x135fc7:boxborderw=7:x=${Math.max(655,markerX-boxWidth/2)}:y=${markerY-boxHeight/2-31}:enable='between(t,${shot.targetAt??1},${shot.targetUntil??shot.seconds-1})'`;
        filter+=`[base]drawbox=x=${markerX-boxWidth/2}:y=${markerY-boxHeight/2}:w=${boxWidth}:h=${boxHeight}:color=0x187dff@0.9:t=3:enable='between(t,${shot.targetAt??1},${shot.targetUntil??shot.seconds-1})'${labelOverlay}[marked];`;
        visual='marked';
        if(shot.target2) {
          const secondY=top+(shot.target2[1]-cropY)*scale;
          const secondX=left+(shot.target2[0]-cropX)*scale;
          filter+=`[marked]drawbox=x=${secondX-112*scale}:y=${secondY-21*scale}:w=${224*scale}:h=${42*scale}:color=0x187dff@0.95:t=3:enable='gte(t,7)'[marked2];`;
          visual='marked2';
        }
      }
    } else if(shot.layers.length) {
      filter+='[0:v]setpts=PTS-STARTPTS[base];';
      for(const [layerIndex,layer] of shot.layers.entries()) {
        args.push('-loop','1','-framerate','30','-i',layer.filename);
        const delay=0.45+layerIndex*(shot.kind==='flow'?1.8:0.65);
        filter+=`[${layerIndex+2}:v]format=rgba,fade=t=in:st=${delay}:d=0.6:alpha=1[layer${layerIndex}];[${visual}][layer${layerIndex}]overlay=x=${layer.x}:y='${layer.y}+45*max(0,1-(t-${delay})/0.8)':shortest=1[reveal${layerIndex}];`;
        visual=`reveal${layerIndex}`;
      }
    } else {
      filter+=`[0:v]scale=2304:1296,zoompan=z='1+0.018*on/${shot.seconds*30}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s=1920x1080:fps=30[base];`;
    }
    const accent = shot.kind==='architecture' || shot.kind==='flow';
    if(accent) {
      filter+=`[${visual}]drawbox=x=80:y=909:w=340:h=5:color=0x1e7fff:t=fill:enable='between(t,1,4)',drawbox=x=450:y=909:w=340:h=5:color=0x1e7fff:t=fill:enable='between(t,4,7)',drawbox=x=820:y=909:w=340:h=5:color=0x1e7fff:t=fill:enable='between(t,7,10)',drawbox=x=1190:y=909:w=340:h=5:color=0x1e7fff:t=fill:enable='gte(t,10)'[accent];`;
      visual='accent';
    }
    filter+=`[${visual}]fade=t=in:st=0:d=0.25:color=0xf5f8fc,fade=t=out:st=${shot.seconds-0.25}:d=0.25:color=0xf5f8fc,format=yuv420p[video];[1:a]atempo=${shot.tempo},adelay=500|500,apad,atrim=duration=${shot.seconds},aresample=48000[audio]`;
    execFileSync(ffmpeg,[...args,'-filter_complex_threads','2','-filter_complex',filter,'-map','[video]','-map','[audio]','-t',String(shot.seconds),'-r','30','-c:v','libx264','-preset','veryfast','-crf','19','-c:a','aac','-b:a','192k','-ac','2',scenePath],{stdio:['ignore','pipe','pipe']});
    console.log(`Rendered ${name}: ${shot.heading.replaceAll('\n',' ')}`);
  }
  if(previewOnly) return;
  await writeFile(path.join(assets,'concat.txt'),shots.map((shot,index)=>`file '${String(index+1).padStart(2,'0')}.mp4'`).join('\n'));
  const melody='0.012*sin(2*PI*523.25*t)*exp(-4*mod(t,2))+0.009*sin(2*PI*659.25*t)*exp(-4*mod(t+1,4))';
  const chords=[[130.81,164.81,196,246.94],[110,130.81,164.81,196],[87.31,130.81,174.61,220],[98,146.83,196,261.63]];
  const pad=chords.map((frequencies,index)=>`eq(mod(floor(t/8),4),${index})*(1-exp(-mod(t,8)))*(1-exp(-(8-mod(t,8))))*(${frequencies.map(frequency=>`0.018*sin(2*PI*${frequency}*t)`).join('+')})`).join('+');
  execFileSync(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','lavfi','-i',`aevalsrc='${pad}+${melody}':s=48000:d=300`,'-af','aecho=0.8:0.6:260|520:0.18|0.08,lowpass=f=2800,afade=t=in:d=3,afade=t=out:st=294:d=6','-t','300','-c:a','pcm_s16le',path.join(assets,'original-music.wav')]);
  execFileSync(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',path.join(assets,'concat.txt'),'-i',path.join(assets,'original-music.wav'),'-filter_complex_threads','2','-filter_complex',`[0:v]subtitles='${path.join(output,'subtitles.ass')}':fontsdir='${path.join(root,'node_modules/@fontsource/ibm-plex-sans/files')}'[video];[0:a]loudnorm=I=-16:TP=-1.5:LRA=9,asplit=2[voice][side];[1:a]volume=0.32[music];[music][side]sidechaincompress=threshold=0.025:ratio=5:attack=15:release=450[ducked];[voice][ducked]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[audio]`,'-map','[video]','-map','[audio]','-t','300','-c:v','libx264','-preset','fast','-crf','19','-c:a','aac','-b:a','192k','-ar','48000','-ac','2','-movflags','+faststart',path.join(output,'Copilot-Incident-Investigation-5min.mp4')],{stdio:['ignore','pipe','pipe']});
  await writeFile(path.join(output,'PRODUCTION-NOTES.md'),`# Copilot-Powered Incident Investigation\n\n- Exactly 300 seconds, 1920 x 1080, 30 fps, H.264 / AAC.\n- Female neural narration: en-US-AriaNeural, synthesized from the included public script.\n- Word-boundary timing drives burned-in subtitles and the separate SRT.\n- Background music is an original procedurally generated ambient arrangement; it is ducked under speech.\n- Server-room photograph: https://unsplash.com/photos/ef010cbdcc31 (image delivery: https://images.unsplash.com/photo-1558494949-ef010cbdcc31). Illustrative imagery, not the deployed environment.\n- The two supplied slide images were recreated as editable HTML in assets/06.html and assets/16.html. Architecture is labelled proposed; savings are assumptions, not measured results.\n- Demo footage comes from previously recorded, verified Copilot investigations. Clips are cropped, time-adjusted and annotated; no new model calls were made.\n- Synthetic telemetry and recovery. No Datadog, repository, Argo CD or GKE connection is claimed.\n- Original source recordings and execution exports remain in the sibling submission-copilot directory.\n- The previous project name is excluded from narration and framing. Application code and stored evidence were not renamed.\n`);
  console.log(`Finished: ${path.join(output,'Copilot-Incident-Investigation-5min.mp4')}`);
}

function duration(filename) {
  const result = spawnSync(ffmpeg, ['-hide_banner', '-i', filename], { encoding: 'utf8' });
  const match = result.stderr.match(/Duration: (\d+):(\d+):(\d+\.\d+)/);
  if (!match) throw new Error(`Cannot determine media duration: ${filename}`);
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

for (const incidentId of ['INC-1042', 'INC-1043']) {
  const { analysis } = JSON.parse(await readFile(path.join(recorded, `${incidentId}-copilot-result.json`), 'utf8'));
  if (analysis?.provider !== 'GitHub Copilot' || !analysis.provenance?.liveInference || !['read_incident_evidence', 'read_incident_runbook'].every(tool => analysis.provenance.toolReads.includes(tool))) throw new Error(`Missing verified Copilot recording: ${incidentId}`);
}

if (process.argv.includes('--probe')) {
  const filters = execFileSync(ffmpeg, ['-hide_banner', '-filters'], { encoding: 'utf8' });
  for (const filter of ['subtitles', 'drawtext', 'zoompan', 'xfade', 'aevalsrc']) {
    if (!filters.includes(filter)) throw new Error(`Missing media capability: ${filter}`);
  }
  for (const clip of ['01', '02', '03', '04', '05', '06']) console.log(`Verified source ${clip}: ${duration(path.join(recorded, 'clips', `${clip}.webm`))} seconds`);
  console.log('Verified inference exports and media capabilities. No app state or credentials accessed.');
} else {
  await build();
}