# SignalDesk Submission

## Title

SignalDesk: Evidence-Led Incident Decisions with Human Review

## Short Description

SignalDesk is a GitHub Copilot-powered on-call investigation workspace that connects an alert to cited evidence, a constrained proposal or owner ticket, explicit human review and a traceable outcome. The website uses the official Copilot SDK with two read-only tools for redacted evidence and existing runbooks. The submitted video records real Copilot investigations of a release regression and an autoscaler ceiling. Dependency findings and credential expiry are additional fixture scenarios. Telemetry and recovery remain synthetic; no cloud or repository writes occur.

## Problem and Approach

On-call engineers often reconcile monitoring, deployment history, workload state and runbooks across several systems. A plausible diagnosis is not enough: the decision needs citations, uncertainty, a reviewable change and a clear authority boundary.

SignalDesk assembles four kinds of evidence in one workflow. The backend validates citations and limits proposals to two fixture paths. Supported scenarios yield a patch draft; ambiguous or owner-controlled work yields a ticket. Review is explicit and recovery is visibly simulated. The prototype's contribution is the enforced decision workflow around AI assistance, not a claim of autonomous production remediation.

## Microsoft and Copilot Integration

- GitHub Copilot SDK powers the website's investigation action when GitHub Copilot is selected. Two live browser investigations were recorded on December 4, 2026. Each result includes a session ID, both required tool reads, a timestamp and validated citations. Authentication/model failures never substitute replay. These are local execution records, not independent attestation.
- GitHub Copilot in VS Code can call three local MCP tools for incident listing, redacted evidence and runbooks. The MCP server is implemented and protocol-tested; a signed-in user's actual Copilot tool invocation is a separate demo step.
- Azure OpenAI is an optional server-side adapter using the v1 Chat Completions endpoint. Mock tests cover payloads and error handling. A live deployment has not been tested in this environment.
- This prototype does not use the managed Azure SRE Agent service.

## Validation

- 19 passing backend, API and MCP tests, including mocked SDK permission, authentication and tool-read checks.
- Two additional real Copilot investigations recorded through the browser, with successful evidence and existing-runbook reads.
- 3 passing end-to-end browser tests covering review/recovery, pause/deduplication/escalation, and layouts at 390, 768 and 1280 pixels.
- Production frontend build succeeds. A large-bundle warning is non-blocking and remains a future optimization.
- Screenshots and downloadable evidence demonstrate the workflow, not measured production impact.

## Submission Files

Use the updated `artifacts/submission-copilot/` directory, not the superseded replay-only `artifacts/submission/` recording:

- `SignalDesk-5-minute-demo.mp4`: exactly five minutes, real browser interactions and Copilot inference, synthetic narration, accelerated interactions and edited hold frames.
- `SignalDesk-presentation.pdf`: seven slides covering problem, architecture, use cases, working workflow, Copilot integration and validation.
- `SignalDesk-architecture.png`: implemented architecture, with browser SDK and separate MCP paths distinguished.
- `SignalDesk-demo-evidence.json` and the two `INC-*-copilot-result.json` files: recorded assessments, citations and tool-read provenance. No credentials are included.
- Original browser clips are retained under `clips/` for inspection. Recovery data is seeded; no production impact was measured.

## Submission Checklist

- [ ] Source repository URL: add your approved destination after publishing only this project.
- [ ] Give judges read access; test access with an account that is not the owner.
- [ ] Upload the reviewed five-minute demo video.
- [ ] Upload the architecture/use-case presentation; use the implemented-versus-roadmap distinction from the architecture document.
- [ ] Include team members and any competition-specific Microsoft technology details.
- [ ] Confirm company approval before publishing, even though this project uses synthetic data.
- [ ] Remove unsupported savings, MTTR or live-autonomy claims from older slides.
- [ ] Confirm final portal submission before Friday, 6:00 PM IST, using the organizer's deadline and timezone.

## Remaining Production Work

Authenticated event intake, real least-privilege connectors, multi-user authorization, protected branch and CI integration, durable audit storage, redaction evaluation and real recovery checks. Measure investigation time and decision quality in a controlled pilot before forecasting operational or financial savings.