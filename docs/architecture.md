# Architecture

## Implemented Prototype

```mermaid
flowchart LR
    Fixtures["Synthetic Datadog / GKE / Argo evidence"] --> Redact["Pattern redaction"]
    Redact --> Engine["Express investigation state machine"]
    UI["React incident workspace"] <--> Engine
    Engine --> Replay["Deterministic runbook analysis"]
    Engine --> SDK["GitHub Copilot SDK: live inference"]
    SDK <--> Tools["Two custom tools: redacted evidence + existing runbook"]
    Engine -. Optional .-> Azure["Azure OpenAI: JSON analysis only"]
    Replay --> Validate["Citation + schema validation"]
    SDK --> Validate
    Azure --> Validate
    Validate --> Proposal["Fixed allowlisted patch OR owner ticket"]
    Proposal --> Review["Explicit local human review"]
    Review --> Recovery["Synthetic recovery replay"]
    Engine --> Audit["In-memory hash-linked audit + exports"]
    Fixtures --> MCP["Read-only stdio MCP server"]
    MCP <--> Copilot["VS Code GitHub Copilot chat"]
```

Solid arrows represent implemented paths. The browser's GitHub Copilot mode makes real remote model calls through the SDK. It exposes only `read_incident_evidence` and `read_incident_runbook`, requires both reads, validates structured results/citations, and records the session ID, tool reads and timestamp. Shell, file access and mutation permissions are denied. Failures never fall back to replay. Copilot analysis does not select arbitrary patches or approve changes.

Two browser investigations were recorded with live Copilot inference on December 4, 2026. All cloud-source observations remain synthetic. Separately, VS Code Copilot can consume fixtures through the MCP process; that process does not mutate browser state. MCP protocol tests do not establish a live VS Code chat invocation. Azure OpenAI is optional and has not been live-verified here. The default selector remains deterministic replay; the submitted video explicitly selects GitHub Copilot.

## Decision Boundary

```mermaid
stateDiagram-v2
    [*] --> New
    New --> Investigated: Validated analysis
    Investigated --> AwaitingReview: Allowlisted patch
    Investigated --> Escalated: No supported automatic fix
    AwaitingReview --> Approved: Exact local confirmation
    Approved --> ReplayComplete: Synthetic verification
    Escalated --> [*]: Export owner ticket
    ReplayComplete --> [*]: Export evidence
```

The local pause switch blocks new workflow mutations. Investigation failures return to New with a retained attempt counter; at most two attempts are allowed per incident per session. Reset starts a new session. No transition writes to a repository or cluster.

## Future Production Architecture

```mermaid
flowchart LR
    DD[Datadog signed event] --> Intake[Authenticated intake + queue]
    Intake --> Read[Least-privilege evidence collectors]
    Read --> Analysis[Redaction + bounded AI investigation]
    Analysis --> Policy[Deterministic policy checks]
    Policy --> MR[Draft PR / MR with evidence]
    MR --> CI[Tests + security scans + policy checks]
    CI --> Human[Authenticated owner approval]
    Human --> Git[Protected branch merge]
    Git --> Argo[Argo CD reconciliation]
    Argo --> GKE[GKE rollout]
    GKE --> Monitor[Real health and SLO checks]
    Monitor --> Ticket[Close or escalate]
    Intake --> Audit[Durable append-only audit]
    Policy --> Audit
    Human --> Audit
    Monitor --> Audit
```

This second diagram is a roadmap, not functionality delivered today. No autonomous merge or secret rotation is planned in the prototype. An autoscaler warning alone must not trigger a capacity change; a package finding alone does not prove exploitability.