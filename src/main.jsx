import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, Bell, BookOpen, Check, CheckCheck, ChevronRight, CircleAlert, Clock3, Copy, FileCode2, Fingerprint, GitPullRequest, Layers3, ListChecks, LoaderCircle, LockKeyhole, Network, Pause, Play, Radio, RotateCcw, Search, ShieldCheck, Sparkles, TerminalSquare, X } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { siDatadog, siKubernetes, siArgo, siGitlab, siGithubcopilot } from 'simple-icons';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-sans/700.css';
import '@fontsource/ibm-plex-mono/400.css';
import './styles.css';

const labels = { new: 'Needs investigation', investigating: 'Investigating', investigated: 'Ready for proposal', 'awaiting-review': 'Awaiting review', approved: 'Review accepted', 'replay-complete': 'Replay complete', escalated: 'Owner review' };
const logos = { Datadog: siDatadog, GKE: siKubernetes, 'Argo CD': siArgo, Repository: siGitlab, Copilot: siGithubcopilot };
function Brand({ name, size = 18 }) {
  const icon = logos[name];
  return icon ? <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label={name} fill={`#${icon.hex}`}><path d={icon.path} /></svg> : <Layers3 size={size} />;
}
function IconButton({ icon: Icon, label, ...props }) { return <button className="icon-button" title={label} aria-label={label} {...props}><Icon size={17} /></button>; }
function Badge({ children, tone = '' }) { return <span className={`badge ${tone}`}>{children}</span>; }
function download(name, text, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; anchor.click(); URL.revokeObjectURL(url);
}

function App() {
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState('INC-1042');
  const [view, setView] = useState('incidents');
  const [tab, setTab] = useState('evidence');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [mode, setMode] = useState('replay');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [review, setReview] = useState(false);
  const [reset, setReset] = useState(false);
  const [phrase, setPhrase] = useState('');
  const [mobileDetail, setMobileDetail] = useState(false);
  useEffect(() => { fetch('/api/state').then(response => { if (!response.ok) throw new Error('Cannot load the local API.'); return response.json(); }).then(setData).catch(err => setError(err.message)); }, []);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 5000); return () => clearTimeout(timer); }, [notice]);
  useEffect(() => {
    if (!review && !reset) return;
    const handler = event => {
      if (event.key === 'Escape') { setReview(false); setReset(false); }
      if (event.key === 'Tab') {
        const controls = [...document.querySelectorAll('.modal button:not(:disabled), .modal input')];
        const first = controls[0]; const last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [review, reset]);
  async function mutate(path, payload = {}) {
    setBusy(true); setError('');
    try {
      const response = await fetch(`/api/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-signaldesk-client': 'local-ui' }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Request failed.');
      setData(result); return result;
    } catch (err) { setError(err.message); return null; }
    finally { setBusy(false); }
  }
  const incident = data?.incidents.find(item => item.id === selected);
  const openCount = data?.incidents.filter(item => !['replay-complete', 'escalated'].includes(item.status)).length ?? 0;
  const reviewCount = data?.incidents.filter(item => item.status === 'awaiting-review').length ?? 0;
  const completedCount = data?.incidents.filter(item => item.status === 'replay-complete').length ?? 0;
  const visible = data?.incidents.filter(item => `${item.title} ${item.service} ${item.id}`.toLowerCase().includes(query.toLowerCase()) && (filter === 'all' || item.status === 'awaiting-review')) ?? [];
  async function act(action) {
    const result = await mutate(`incidents/${selected}/${action}`, action === 'investigate' ? { mode } : {});
    if (result && action === 'propose') setTab('proposal');
    if (result && action === 'verify') setTab('recovery');
  }
  function exportIncident() {
    download(`${selected}-evidence.json`, JSON.stringify({ disclaimer: 'Synthetic demonstration evidence. No external action executed.', exportedAt: new Date().toISOString(), incident, audit: data.audit.filter(event => event.incidentId === selected) }, null, 2), 'application/json');
    setNotice('Evidence bundle downloaded.');
  }
  const navigation = [{ id: 'incidents', icon: Activity, text: 'Incident workspace' }, { id: 'architecture', icon: Network, text: 'System map' }, { id: 'runbooks', icon: BookOpen, text: 'Runbooks' }, { id: 'audit', icon: Fingerprint, text: 'Audit trail' }];
  return <div className="app-shell">
    <aside className="sidebar">
      <a className="wordmark" href="#" onClick={event => { event.preventDefault(); setView('incidents'); }}><span className="brand-mark"><Radio size={22} /></span>SignalDesk<span className="brand-period">.</span></a>
      <div className="workspace-label">PLATFORM OPERATIONS</div>
      <nav aria-label="Main navigation">{navigation.map(({ id, icon: Icon, text }) => <button key={id} aria-label={text} title={text} className={`nav-item ${view === id ? 'active' : ''}`} onClick={() => setView(id)}><Icon size={18} /><span>{text}</span>{id === 'incidents' && <span className="nav-count">{openCount}</span>}</button>)}</nav>
      <div className="sidebar-divider" />
      <div className="workspace-label">EVIDENCE SOURCES</div>
      {['Datadog', 'Argo CD', 'GKE'].map(name => <div className="sidebar-source" key={name}><Brand name={name} /><span>{name}</span><small>REPLAY</small></div>)}
      <div className="sidebar-bottom"><ShieldCheck size={23} /><strong>Observe. Propose. Review.</strong><span>No external write access</span><div className="team-avatar">SD</div><div><b>Hackathon workspace</b><small>Local session</small></div></div>
    </aside>
    <div className="main-shell">
      <header className="topbar"><div className="breadcrumb">Workspace <ChevronRight size={14} /> <strong>{navigation.find(item => item.id === view)?.text}</strong></div><div className="topbar-actions"><Badge tone="amber"><span className="status-dot" />Synthetic replay</Badge><IconButton icon={RotateCcw} label="Reset demo session" onClick={() => setReset(true)} disabled={busy || !data} /><span className="avatar">JS</span></div></header>
      <main>
        <div className="page-heading"><div><div className="eyebrow">HUMAN-REVIEWED OPERATIONS</div><h1>{view === 'incidents' ? 'From signal to a safer decision.' : view === 'architecture' ? 'One workflow. Clear boundaries.' : view === 'runbooks' ? 'Context before action.' : 'Every decision, accounted for.'}</h1><p>{view === 'incidents' ? 'Incident workspace / staging & production scenarios' : view === 'architecture' ? 'Prototype integration map and trust boundaries' : view === 'runbooks' ? 'Versioned investigation policies / four alert classes' : 'Session-scoped event history / hash-linked entries'}</p></div><div className="heading-actions"><button className="button secondary" onClick={() => { window.location.href = '/api/export'; }} disabled={!data}><ArrowDownToLine size={16} />Export session</button></div></div>
        {error && <div role="alert" className="message error"><CircleAlert size={18} /><span>{error}</span><IconButton icon={X} label="Dismiss error" onClick={() => setError('')} /></div>}
        {notice && <div role="status" className="toast"><Check size={17} />{notice}</div>}
        {!data ? <div className="loading-state"><LoaderCircle className="spin" />Loading workspace...</div> : <>
          <section className="summary-strip" aria-label="Session overview"><div><span className="summary-icon coral"><Bell size={19} /></span><span><small>Open scenarios</small><strong>{String(openCount).padStart(2, '0')}</strong></span><span className="summary-note">{data.incidents.length} seeded alerts</span></div><div><span className="summary-icon amber"><GitPullRequest size={19} /></span><span><small>Awaiting review</small><strong>{String(reviewCount).padStart(2, '0')}</strong></span><span className="summary-note">Human gate</span></div><div><span className="summary-icon green"><CheckCheck size={19} /></span><span><small>Replays completed</small><strong>{String(completedCount).padStart(2, '0')}</strong></span><span className="summary-note">Not live recovery</span></div><div className="pause-cell"><ShieldCheck size={22} /><span><small>Local workflow</small><strong className="word-value">{data.paused ? 'Paused' : 'Enabled'}</strong></span><button className={`switch ${data.paused ? 'is-paused' : ''}`} role="switch" aria-checked={!data.paused} aria-label="Workflow enabled" title={data.paused ? 'Resume local workflow' : 'Pause local workflow'} disabled={busy} onClick={() => mutate('paused', { paused: !data.paused })}><span /></button></div></section>
          {data.paused && <div className="message warning"><Pause size={18} />Workflow paused. Investigation, proposal and review actions are blocked.</div>}
          {view === 'incidents' && <div className={`incident-layout ${mobileDetail ? 'mobile-detail' : ''}`}>
            <section className="queue" aria-label="Incident queue"><div className="queue-heading"><h2>Alert inbox</h2><span className="muted">{data.incidents.length}</span></div><label className="search"><Search size={16} /><input aria-label="Search incidents" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search service or incident" /></label><div className="segmented"><button className={filter === 'all' ? 'selected' : ''} onClick={() => setFilter('all')}>All alerts</button><button className={filter === 'awaiting-review' ? 'selected' : ''} onClick={() => setFilter('awaiting-review')}>Needs review {reviewCount > 0 && `(${reviewCount})`}</button></div><div className="queue-list">{visible.map(item => <button className={`incident-item ${selected === item.id ? 'selected' : ''}`} key={item.id} onClick={() => { setSelected(item.id); setTab('evidence'); setMobileDetail(true); }}><div className="item-top"><span className={`severity-dot ${item.severity}`} /><code>{item.id}</code><span>{item.received}</span></div><h3>{item.title}</h3><div className="item-service">{item.service}<span>{item.environment}</span></div><div className="item-bottom"><span className={`item-status ${item.status}`}>{labels[item.status]}</span><ChevronRight size={15} /></div></button>)}{visible.length === 0 && <div className="empty-small">No matching alerts.</div>}</div><div className="queue-footer"><Fingerprint size={15} />Replay fixtures, not live incidents</div></section>
            <section className="incident-detail" aria-label="Selected incident">
              <div className="detail-header"><button className="back-button" onClick={() => setMobileDetail(false)}><ArrowLeft size={16} />Inbox</button><div className="detail-meta"><Badge tone={incident.severity === 'critical' ? 'red' : 'amber'}>{incident.severity}</Badge><code>{incident.id}</code><span>/</span><span>{incident.environment}</span><div className="detail-tools"><IconButton icon={Copy} label="Copy incident summary" onClick={async () => { try { await navigator.clipboard.writeText(`${incident.id}: ${incident.title}\nSynthetic scenario. ${incident.summary}`); setNotice('Incident summary copied.'); } catch { setError('Clipboard unavailable. Use Export evidence instead.'); } }} /><IconButton icon={ArrowDownToLine} label="Export incident evidence" onClick={exportIncident} /></div></div><h2>{incident.title}</h2><p>{incident.summary}</p><div className="detail-service"><Layers3 size={15} /><strong>{incident.service}</strong><span className="dot-divider" /><BookOpen size={14} /><span>{incident.runbook}</span></div></div>
              <Pipeline incident={incident} />
              <div className="tabs" role="tablist" aria-label="Incident details">{[{ id: 'evidence', text: 'Evidence', count: incident.evidence.length }, { id: 'proposal', text: 'Proposal', count: incident.draft ? 1 : null }, { id: 'recovery', text: 'Recovery' }].map(item => <button role="tab" aria-selected={tab === item.id} aria-controls={`panel-${item.id}`} id={`tab-${item.id}`} key={item.id} className={tab === item.id ? 'active' : ''} onClick={() => setTab(item.id)}>{item.text}{item.count && <span>{item.count}</span>}</button>)}<span className="tab-end"><LockKeyhole size={13} />Read-only evidence</span></div>
              <div className="tab-content" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
                {tab === 'evidence' && <>
                  <div className="chart-heading"><div><h3>{incident.metricLabel}</h3><span>Synthetic 12-sample window</span></div><div className="metric-number">{incident.before}<small>{incident.unit}</small><Badge tone={incident.severity === 'critical' ? 'red' : 'amber'}>Alert window</Badge></div></div><MetricChart incident={incident} />
                  <div className="section-heading"><h3>Collected evidence</h3><span>{incident.evidence.length} sources linked</span></div>
                  <div className="evidence-list">{incident.evidence.map(entry => <details className="evidence-row" key={entry.id} open><summary><span className="source-icon"><Brand name={entry.source} /></span><span><strong>{entry.title}</strong><small>{entry.source} <span>/</span> {entry.id}</small></span><time>{entry.observed}</time><ChevronRight size={15} /></summary><p>{entry.detail}</p></details>)}</div>
                </>}
                {tab === 'proposal' && <Proposal incident={incident} onReview={() => { setPhrase(''); setReview(true); }} disabled={busy || data.paused} onDownload={() => { download(`${selected}.patch`, incident.draft.diff, 'text/x-diff'); setNotice('Proposal patch downloaded. Nothing pushed.'); }} />}
                {tab === 'recovery' && <Recovery incident={incident} onVerify={() => act('verify')} disabled={busy || data.paused} />}
              </div>
              <div className="detail-footer"><span><ShieldCheck size={15} />No cluster or repository writes</span><span>Session data resets on server restart</span></div>
            </section>
            <aside className="assessment"><div className="assessment-heading"><span className="agent-icon"><Sparkles size={20} /></span><div><h2>Investigation</h2><span>Evidence-led, review-gated</span></div></div><label className="mode-select">Analysis source<select value={incident.analysis ? ({ 'GitHub Copilot': 'copilot', 'Azure OpenAI': 'ai', 'Runbook replay': 'replay' }[incident.analysis.provider] ?? mode) : mode} disabled={busy || incident.status !== 'new'} onChange={event => setMode(event.target.value)}><option value="replay">Runbook replay</option><option value="copilot" disabled={!data.copilotAvailable}>GitHub Copilot</option><option value="ai" disabled={!data.aiConfigured}>Azure AI {data.aiConfigured ? '' : '(not configured)'}</option></select></label>
              {!incident.analysis ? <div className="investigate-empty"><div className="context-stack"><FileCode2 size={27} /><span /><BookOpen size={27} /></div><h3>Evidence is ready.</h3><p>{incident.evidence.length} redacted evidence items<br />1 matching runbook</p><button className="button primary full" onClick={() => act('investigate')} disabled={busy || data.paused}>{busy ? <LoaderCircle size={17} className="spin" /> : <Sparkles size={17} />}{busy ? 'Investigating...' : 'Investigate alert'}</button><small>{mode === 'replay' ? 'Deterministic runbook analysis' : mode === 'copilot' ? 'Copilot SDK / CLI sign-in required' : 'Redacted fixtures sent to Azure'}</small></div> : <div className="analysis-result"><Badge tone="green"><Check size={12} />Investigation complete</Badge><div className="analysis-provider">{incident.analysis.provider}</div><h3>Assessment</h3><p>{incident.analysis.summary}</p><div className="confidence"><CircleAlert size={14} />{incident.analysis.confidence}</div><h3>Evidence references</h3><div className="citations">{incident.analysis.evidenceIds.map(id => <button key={id} onClick={() => { setTab('evidence'); document.querySelector('.tab-content')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }}>{id}<ArrowUpRight size={11} /></button>)}</div><h3>Recommended next steps</h3><ol>{incident.analysis.nextSteps.map(step => <li key={step}>{step}</li>)}</ol>{incident.status === 'investigated' && <button className="button primary full" onClick={() => act('propose')} disabled={busy || data.paused}>{incident.proposal ? <GitPullRequest size={16} /> : <ArrowUpRight size={16} />}{incident.proposal ? 'Prepare proposal' : 'Prepare owner ticket'}</button>}{incident.status === 'awaiting-review' && <button className="button primary full" onClick={() => setTab('proposal')}><GitPullRequest size={16} />Review proposal</button>}{incident.status === 'approved' && <button className="button primary full" onClick={() => setTab('recovery')}><Play size={16} />Open recovery replay</button>}{incident.status === 'replay-complete' && <div className="completion-note"><CheckCheck size={18} />Replay complete. Live recovery unverified.</div>}{incident.status === 'escalated' && <div className="completion-note amber"><ArrowUpRight size={18} />Owner ticket drafted. No automatic fix.</div>}</div>}
              {incident.analysis?.provenance && <section className="copilot-provenance"><h3><Brand name="Copilot" size={17} />Copilot execution</h3><p>Live inference / synthetic evidence</p><code>{incident.analysis.provenance.sessionId}</code><ul>{incident.analysis.provenance.toolReads.map(name => <li key={name}>{name}</li>)}</ul><time>{incident.analysis.provenance.completedAt}</time></section>}
              <div className="guardrails"><div><ShieldCheck size={16} /><h3>Enforced boundaries</h3></div><p><Check size={13} />Allowlisted proposal paths</p><p><Check size={13} />Explicit review confirmation</p><p><Check size={13} />No shell or mutation tools</p><p><Check size={13} />Local audit on every action</p></div><button className="replay-alert" onClick={async () => { const result = await mutate('replay-alert', { scenario: selected, eventId: `demo-${selected}` }); if (result) setNotice(result.routed.deduplicated ? 'Duplicate alert suppressed.' : 'Sample alert routed to this incident.'); }} disabled={busy || data.paused}><RotateCcw size={14} />Replay incoming alert<span>{incident.duplicateCount > 0 ? `${incident.duplicateCount} deduped` : ''}</span></button>
            </aside>
          </div>}
          {view === 'architecture' && <Architecture aiConfigured={data.aiConfigured} />}
          {view === 'runbooks' && <section className="runbook-grid">{data.incidents.map(item => <article key={item.id}><div className="section-heading"><BookOpen size={22} /><Badge>{item.category}</Badge></div><h2>{item.runbook}</h2><p>{item.finding}</p><ol>{item.nextSteps.map(step => <li key={step}>{step}</li>)}</ol><div className="runbook-footer"><ShieldCheck size={15} />{item.proposal ? 'Allowlisted proposal + review' : 'Escalate to the owner'}</div></article>)}</section>}
          {view === 'audit' && <section className="audit-view"><div className="section-heading"><h2>Session audit</h2><Badge>{data.audit.length} events</Badge></div><p className="muted">Hash-linked in memory. Export for the demo record; not durable or externally tamper-proof storage.</p><div className="audit-list">{[...data.audit].reverse().map(event => <article key={event.id}><span className="audit-event-icon"><Fingerprint size={17} /></span><div><div className="audit-title"><strong>{event.action}</strong><code>{event.incidentId}</code><time>{new Date(event.at).toLocaleTimeString()}</time></div><p>{event.detail}</p><code className="audit-hash">sha256 {event.hash.slice(0, 32)}...</code></div></article>)}</div></section>}
        </>}
        <footer className="page-footer"><span>SignalDesk / Hackathon prototype</span><span>Human judgment stays in the loop.</span></footer>
      </main>
    </div>
    {(review || reset) && <div className="modal-backdrop" onClick={event => { if (event.target === event.currentTarget && !busy) { setReview(false); setReset(false); } }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><span className="summary-icon green"><ShieldCheck size={22} /></span><IconButton icon={X} label="Close dialog" disabled={busy} onClick={() => { setReview(false); setReset(false); }} /></div><h2 id="modal-title">{reset ? 'Reset this demo session?' : 'Review the proposal'}</h2><p>{reset ? 'All local investigations, approvals and audit entries will be cleared. Export your evidence first.' : 'This records a local review decision only. It does not open a merge request, deploy a change or authenticate a production approver.'}</p>{review && <><div className="review-summary"><GitPullRequest size={19} /><strong>{incident.draft.title}</strong></div><label className="approval-label">Type <code>{incident.draft.approvalPhrase}</code><input autoFocus value={phrase} onChange={event => setPhrase(event.target.value)} placeholder="Review confirmation" autoComplete="off" /></label></>}<div className="modal-actions"><button className="button secondary" autoFocus={reset} disabled={busy} onClick={() => { setReview(false); setReset(false); }}>Cancel</button><button className="button primary" disabled={busy || (review && phrase !== incident.draft.approvalPhrase)} onClick={async () => { const result = reset ? await mutate('reset') : await mutate(`incidents/${selected}/approve`, { phrase }); if (result) { setReview(false); setReset(false); setTab(reset ? 'evidence' : 'recovery'); setNotice(reset ? 'Demo session reset.' : 'Review accepted. No external changes made.'); } }}>{reset ? 'Reset session' : 'Accept demo proposal'}<Check size={16} /></button></div></section></div>}
  </div>;
}

function Pipeline({ incident }) {
  const index = { new: 0, investigating: 1, investigated: 1, 'awaiting-review': 2, approved: 3, 'replay-complete': 4, escalated: 2 }[incident.status];
  return <div className="pipeline" aria-label="Investigation progress">{['Detected', 'Investigated', 'Proposed', 'Reviewed', 'Replay verified'].map((label, step) => <React.Fragment key={label}>{step > 0 && <span className={`pipeline-line ${step <= index ? 'done' : ''}`} />}<div className={`pipeline-step ${step <= index ? 'done' : ''} ${step === index ? 'current' : ''}`}><span>{step < index || index === 4 ? <Check size={12} /> : step + 1}</span><small>{incident.status === 'escalated' && step === 2 ? 'Escalated' : label}</small></div></React.Fragment>)}</div>;
}
function MetricChart({ incident, recovery = false }) {
  const series = (recovery ? incident.recovery : incident.series).map((value, index) => ({ sample: index + 1, value }));
  return <div className="metric-chart" role="img" aria-label={`${incident.metricLabel}: ${series.map(entry => entry.value).join(', ')} ${incident.unit}. Synthetic data.`}><ResponsiveContainer width="100%" height="100%"><AreaChart data={series} margin={{ top: 12, right: 14, left: -25, bottom: 0 }}><defs><linearGradient id={recovery ? 'recoveryFill' : 'metricFill'} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={recovery ? '#168373' : '#d57553'} stopOpacity={0.2} /><stop offset="100%" stopColor={recovery ? '#168373' : '#d57553'} stopOpacity={0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#e8eceb" strokeDasharray="3 3" /><XAxis dataKey="sample" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#89938f' }} tickFormatter={value => `${value}`} /><YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#89938f' }} /><Tooltip contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid #dde5e1' }} formatter={value => [`${value}${incident.unit}`, incident.metricLabel]} labelFormatter={value => `Sample ${value}`} />{incident.category === 'deployment' && <ReferenceLine y={5} stroke="#be8468" strokeDasharray="4 4" />}<Area type="monotone" dataKey="value" stroke={recovery ? '#168373' : '#cb6d4c'} strokeWidth={2.5} fill={`url(#${recovery ? 'recoveryFill' : 'metricFill'})`} isAnimationActive={false} /></AreaChart></ResponsiveContainer></div>;
}
function Proposal({ incident, onReview, onDownload, disabled }) {
  if (incident.ticket) return <div className="ticket-view"><Badge tone="amber">Owner action required</Badge><h2>{incident.ticket.title}</h2><p>Local ticket draft / {incident.ticket.owner}</p><ol>{incident.ticket.checklist.map(item => <li key={item}>{item}</li>)}</ol><button className="button secondary" onClick={() => download(`${incident.id}-ticket.md`, `# ${incident.ticket.title}\n\nSynthetic scenario. Local draft; not submitted.\n\nOwner: ${incident.ticket.owner}\n\n${incident.ticket.checklist.map(item => `- [ ] ${item}`).join('\n')}\n\nEvidence: ${incident.ticket.evidenceIds.join(', ')}`)}><ArrowDownToLine size={16} />Export ticket</button></div>;
  if (!incident.draft) return <div className="empty-state"><GitPullRequest size={34} /><h3>No proposal yet</h3><p>{incident.analysis ? 'The investigation is ready for a proposal or owner ticket.' : 'An evidence-backed investigation is required first.'}</p></div>;
  return <div className="proposal-view"><div className="section-heading"><Badge tone="violet">Local proposal</Badge><IconButton icon={ArrowDownToLine} label="Download proposal patch" onClick={onDownload} /></div><h2>{incident.draft.title}</h2><p>{incident.draft.rationale}</p><div className="diff-view"><div><FileCode2 size={15} /><code>{incident.draft.path}</code></div><pre>{incident.draft.diff.split('\n').map((line, index) => <span key={index} className={line.startsWith('+') && !line.startsWith('+++') ? 'added' : line.startsWith('-') && !line.startsWith('---') ? 'removed' : 'diff-context'}>{line || ' '}</span>)}</pre></div><div className="checks-grid">{incident.draft.checks.map(check => <span key={check.label}><Check size={14} />{check.label}</span>)}</div><div className="ci-pending"><CircleAlert size={16} />CI not run. A real MR must pass repository checks.</div><h3>Rollback & review</h3><p>{incident.draft.rollback}</p>{incident.status === 'awaiting-review' ? <button className="button primary" disabled={disabled} onClick={onReview}><ShieldCheck size={16} />Review proposal<ArrowRight size={15} /></button> : <Badge tone="green"><Check size={13} />Local review accepted</Badge>}</div>;
}
function Recovery({ incident, onVerify, disabled }) {
  if (!incident.verification) return <div className="empty-state"><Activity size={36} /><h3>{incident.status === 'approved' ? 'Ready to replay the recovery' : 'Review comes before recovery'}</h3><p>No live deployment is performed. This loads the scenario's synthetic post-change evidence.</p>{incident.status === 'approved' && <button className="button primary" disabled={disabled} onClick={onVerify}><Play size={16} />Run recovery replay</button>}</div>;
  return <div className="recovery-view"><Badge tone="green"><CheckCheck size={13} />Recovery replay complete</Badge><h2>Signal returned to baseline.</h2><p className="muted">Synthetic post-change fixture. Not a live recovery measurement.</p><div className="recovery-numbers"><div><small>Before / fixture</small><strong>{incident.before}{incident.unit}</strong></div><ArrowRight size={25} /><div><small>After / fixture</small><strong>{incident.after}{incident.unit}</strong></div></div><MetricChart incident={incident} recovery /><div className="message success"><ShieldCheck size={18} /><span>Demo workflow verified. Live rollout, integration tests and production approval remain outside this prototype.</span></div></div>;
}
function Architecture({ aiConfigured }) {
  const nodes = [{ name: 'Datadog', title: 'Detect', detail: 'Alerts, logs, findings', badge: 'Fixture adapter' }, { name: 'Copilot', title: 'Investigate', detail: 'Evidence + existing runbook', badge: 'Copilot SDK' }, { name: 'Repository', title: 'Propose', detail: 'Allowlisted patch + evidence', badge: 'Local draft' }, { name: 'Argo CD', title: 'Review & sync', detail: 'Human gate / GitOps', badge: 'Sync not connected' }, { name: 'GKE', title: 'Verify', detail: 'Post-change signals', badge: 'Recovery replay' }];
  return <section className="architecture-view"><div className="section-heading"><h2>Evidence in. Reviewed proposals out.</h2><Badge tone="green"><LockKeyhole size={12} />No external write tools</Badge></div><div className="architecture-flow">{nodes.map((node, index) => <React.Fragment key={node.name}>{index > 0 && <ArrowRight className="flow-arrow" size={22} />}<div className="architecture-node"><span className="node-number">0{index + 1}</span><Brand name={node.name} size={39} /><h3>{node.title}</h3><strong>{node.name}</strong><p>{node.detail}</p><Badge>{node.badge}</Badge></div></React.Fragment>)}</div><div className="architecture-boundary"><ShieldCheck size={25} /><div><h3>Approval is enforced by code, not by a prompt.</h3><p>The model cannot approve proposals, choose arbitrary files or mutate infrastructure. Review only unlocks a labelled recovery replay.</p></div></div><div className="integration-table"><div className="table-header"><span>Integration</span><span>Implemented now</span><span>Boundary</span></div>{[['Datadog / GKE / Argo CD', 'Synthetic evidence adapters', 'No live credentials'], ['GitHub Copilot SDK', 'Browser investigation + tool-read provenance', 'Two read-only tools; sign-in required'], ['VS Code Copilot', 'Separate read-only stdio MCP tools', 'No mutation tools'], ['Azure OpenAI', aiConfigured ? 'Configured on server' : 'Adapter available; not configured', 'Diagnosis only'], ['Repository workflow', 'Patch and ticket export', 'No external MR created'], ['Recovery verification', 'Synthetic metric replay', 'Not production evidence']].map(row => <div className="table-row" key={row[0]}>{row.map(cell => <span key={cell}>{cell}</span>)}</div>)}</div></section>;
}

createRoot(document.getElementById('root')).render(<App />);