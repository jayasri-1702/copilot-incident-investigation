# Five-Minute Demo

## Before Recording

- Start the authenticated app and open http://127.0.0.1:4175 at 1440 x 1000 or a comparable desktop resolution. Use `npm run dev:copilot` for memory-only authentication when Keychain storage is unavailable; enter the token privately before recording.
- Reset the session using the top-right reset icon. Close private tabs, terminals and notifications.
- Select GitHub Copilot as the analysis source. Confirm a live investigation works before recording; do not substitute replay and call it Copilot.
- Open the System map once to check assets. Return to Incident workspace.
- The website uses SDK custom tools, not the separate VS Code MCP server. Do not show authentication prompts, tokens or unrelated corporate files.
- On macOS, use Shift-Command-5 to record the browser window, with your microphone enabled. Record your own voice for the strongest submission.

## Run of Show

| Time | Screen and action | Narration |
| --- | --- | --- |
| 0:00-0:30 | Workspace and four alerts | "SignalDesk helps an on-call engineer move from an alert to a reviewable decision. Today we demonstrate a working local prototype. Telemetry and recovery are synthetic; we never deploy to a real cluster." |
| 0:30-1:15 | INC-1042 evidence; expand log | "The error monitor, release marker and readiness signal line up. Every observation has a citation ID. The sample bearer credential is redacted before analysis. The model should treat logs as evidence, not instructions." |
| 1:15-2:00 | Select GitHub Copilot; investigate; show assessment, citations and execution panel | "This is a real Copilot SDK call. Copilot reads the redacted evidence and existing runbook through two restricted tools. Both reads and valid citations are required. The session ID, tool reads and timestamp are shown. Evidence is synthetic; analysis is generated live." |
| 2:00-2:45 | Prepare proposal; Review proposal; show disabled acceptance, enter APPROVE INC-1042 | "The candidate patch changes only an allowlisted image tag. CI has not run. The reviewer must check migration compatibility. The backend enforces the gate; a model cannot approve its own change." |
| 2:45-3:15 | Accept; Run recovery replay; export evidence | "Acceptance enables a synthetic recovery replay, not a deployment. The seeded error rate returns to baseline. The export includes the evidence and audit history so the decision can be inspected." |
| 3:15-3:50 | Select INC-1043 and GitHub Copilot; investigate; prepare owner ticket | "Copilot also investigates the capacity case. CPU is 118 percent of a small request, the HPA is healthy, and backlog age is zero. Backend policy offers an owner ticket, not an automatic replica increase. Copilot supplies the evidence-based next checks." |
| 3:50-4:20 | Audit trail; return and toggle pause | "Each action has a local hash-linked audit entry. This is not durable production audit storage. The pause switch stops new actions. External writes remain unavailable throughout." |
| 4:20-5:00 | System map; integration boundaries | "Our next step is authenticated, read-only connectors, protected PR workflows and real post-change monitoring. The working prototype already demonstrates evidence citation, bounded proposals, refusal to invent a fix and explicit human review. We have tested the API, MCP protocol and desktop/mobile workflow; production savings are not yet measured." |

## Optional VS Code MCP Segment

The submitted website demonstration already uses Copilot. A separate VS Code chat can show `get_incident_evidence` and `get_runbook` only after personally verifying that chat integration. Open this folder alone, start its MCP server, and disable unrelated chat tools. Do not conflate the browser's two SDK tools with the three MCP tools. MCP protocol tests alone are not a live chat demonstration.

## Recording Honesty

Run `npm run submission -- --copilot` to produce the verified walkthrough in `artifacts/submission-copilot/`. Its eight scenes each last 37.5 seconds, for exactly five minutes. It records real Copilot investigations, uses macOS synthetic speech, accelerates interactions (including model waits), and appends verified screenshot hold frames. Original clips and execution exports are retained. Model failures stop the recording instead of falling back to replay. Live inference does not make the fixture telemetry or recovery real. Review it before submission; personal narration is also an option.

The earlier video under `artifacts/submission/` is replay-only and superseded. Never submit that version as evidence of live Copilot integration. Revoke the temporary token after demonstrating the app.