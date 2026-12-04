export const fixtures = [
  {
    id: 'INC-1042', service: 'checkout-api', title: 'Error rate increased after deployment',
    severity: 'critical', category: 'deployment', environment: 'staging', received: '2 min ago',
    summary: 'HTTP 5xx rose from 0.2% to 18.4% after release 2.8.1. The previous release is the rollback candidate.',
    metricLabel: 'HTTP 5xx', unit: '%', before: 18.4, after: 0.2,
    series: [0.2, 0.3, 0.2, 0.3, 0.2, 0.4, 4.8, 12.1, 17.8, 18.4, 18.1, 18.4],
    recovery: [18.4, 17.1, 12.8, 8.4, 3.2, 1.1, 0.4, 0.2, 0.3, 0.2, 0.2, 0.2],
    evidence: [
      { id: 'DD-01', source: 'Datadog', title: 'Error-rate monitor', detail: '5xx rate: 18.4%; threshold: 5%. Baseline before deployment: 0.2%. Alert onset follows the release marker by 2 minutes.', observed: '14:32:00', kind: 'metric' },
      { id: 'ARGO-01', source: 'Argo CD', title: 'Release marker', detail: 'checkout-api synced to image 2.8.1 at 14:30. Previous healthy image: 2.8.0. The example GitOps values file controls this image tag.', observed: '14:30:00', kind: 'deployment' },
      { id: 'GKE-01', source: 'GKE', title: 'Container health', detail: 'Deployment 2/3 available. New ReplicaSet: readiness failures on /health/ready. Old ReplicaSet: 3/3 previously available.', observed: '14:33:00', kind: 'workload' },
      { id: 'LOG-01', source: 'Datadog', title: 'Application error sample', detail: 'ERROR database pool exhausted; version=2.8.1; request_id=demo-7f01; authorization=Bearer demo-secret-not-a-real-token', observed: '14:33:10', kind: 'log' }
    ],
    finding: 'The error spike correlates with release 2.8.1 and readiness failures in its ReplicaSet. A release regression is the leading hypothesis, not a proven root cause.',
    nextSteps: ['Review the rollback diff against the previous healthy release.', 'Confirm there are no incompatible database migrations.', 'After an approved rollout, check error rate and readiness.'],
    confidence: 'Strong correlation', runbook: 'Release regression',
    proposal: { path: 'apps/checkout-api/values.staging.yaml', before: 'image:\n  tag: "2.8.1"\n', after: 'image:\n  tag: "2.8.0"\n', title: 'Roll back checkout-api to 2.8.0', rationale: 'Return to the previous healthy release while the regression is investigated.', rollback: 'Reapply 2.8.1 only after the regression and migration compatibility have been reviewed.', evidenceIds: ['DD-01', 'ARGO-01', 'GKE-01'], approvalPhrase: 'APPROVE INC-1042' }
  },
  {
    id: 'SEC-208', service: 'notification-worker', title: 'Patch available for demo dependency finding',
    severity: 'high', category: 'security', environment: 'staging', received: '8 min ago',
    summary: 'A synthetic vulnerability finding has a same-major patch candidate. This is demonstration data, not a real CVE advisory.',
    metricLabel: 'Open demo findings', unit: '', before: 1, after: 0,
    series: [0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1], recovery: [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
    evidence: [
      { id: 'SEC-01', source: 'Datadog', title: 'Synthetic security finding', detail: 'DEMO-ADVISORY-001: example-parser 1.4.2 is flagged by the fixture. Patch candidate: 1.4.3. This is not a real package advisory.', observed: '14:24:00', kind: 'security' },
      { id: 'REPO-01', source: 'Repository', title: 'Manifest context', detail: 'apps/notification-worker/package.json declares example-parser 1.4.2. A real dependency change must also regenerate its lockfile and pass tests.', observed: '14:24:10', kind: 'file' },
      { id: 'SEC-02', source: 'Datadog', title: 'Reachability evidence', detail: 'Package present in the sample inventory; no runtime exploitability evidence. Severity does not establish reachability.', observed: '14:24:20', kind: 'security' }
    ],
    finding: 'A same-major patch candidate exists in the synthetic advisory. Runtime reachability is unknown; prepare a proposal for review rather than claiming exploitability or a verified fix.',
    nextSteps: ['Validate the advisory and fixed version against the real upstream source.', 'Regenerate the lockfile and run compatibility tests.', 'Rescan the built image before closing the finding.'],
    confidence: 'Needs validation', runbook: 'Vulnerability triage',
    proposal: { path: 'apps/notification-worker/package.json', before: '{\n  "dependencies": { "example-parser": "1.4.2" }\n}\n', after: '{\n  "dependencies": { "example-parser": "1.4.3" }\n}\n', title: 'Review example-parser patch candidate', rationale: 'Illustrate an evidence-linked patch proposal. The package and advisory are synthetic.', rollback: 'Revert the dependency and lockfile together if compatibility tests fail.', evidenceIds: ['SEC-01', 'REPO-01'], approvalPhrase: 'APPROVE SEC-208' }
  },
  {
    id: 'INC-1043', service: 'iot-connect', title: 'Autoscaler at its configured ceiling',
    severity: 'warning', category: 'capacity', environment: 'staging', received: '12 min ago',
    summary: 'CPU utilization is high relative to a small request. The HPA is healthy and capped at 3. More evidence is needed before changing capacity.',
    metricLabel: 'CPU / request', unit: '%', before: 118, after: 118,
    series: [93, 105, 110, 116, 122, 118, 120, 116, 119, 122, 118, 118], recovery: [],
    evidence: [
      { id: 'GKE-02', source: 'GKE', title: 'HPA status', detail: 'AbleToScale=True; ScalingActive=True; ScalingLimited=True. Current=3, desired=3, maximum=3. CPU=118% of request; target=70%.', observed: '14:20:00', kind: 'workload' },
      { id: 'DD-02', source: 'Datadog', title: 'Pub/Sub sample', detail: 'oldest_unacked_message_age=0 seconds. Exactly one series. Fetch failures=0. No backlog-driven scale-out evidence.', observed: '14:20:05', kind: 'metric' },
      { id: 'REPO-02', source: 'Repository', title: 'Resource configuration', detail: 'CPU request=10m; limit=50m. 118% utilization means about 11.8m, not node exhaustion. Replica limits 1-3 predate this alert.', observed: '14:20:10', kind: 'file' }
    ],
    finding: 'This is a configured ceiling, not proof of an autoscaler failure. CPU relative to a 10m request can keep replicas at 3 even without a backlog. Capacity changes need latency, throttling and load evidence.',
    nextSteps: ['Check sustained latency and CPU throttling.', 'Ask the service owner to review resource requests against baseline usage.', 'Do not raise max replicas merely to clear ScalingLimited.'],
    confidence: 'Insufficient for a fix', runbook: 'Scaling at capacity', proposal: null
  },
  {
    id: 'OPS-317', service: 'partner-gateway', title: 'Credential expires in 12 days',
    severity: 'warning', category: 'rotation', environment: 'production', received: '20 min ago',
    summary: 'A scheduled expiry reminder requires the credential owner. Secret material is never requested or sent to the model.',
    metricLabel: 'Days to expiry', unit: 'd', before: 12, after: 12,
    series: [23, 22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12], recovery: [],
    evidence: [
      { id: 'DD-03', source: 'Datadog', title: 'Expiry monitor', detail: 'Sample partner credential expires in 12 days. The reminder window is 14 days. No credential value is collected.', observed: '14:12:00', kind: 'metric' },
      { id: 'REPO-03', source: 'Repository', title: 'Rotation ownership', detail: 'Owner: platform-oncall. Renewal occurs in the credential issuer, outside GitOps. External Secrets distributes an existing value; it does not renew it.', observed: '14:12:10', kind: 'file' }
    ],
    finding: 'An authorized owner must renew this credential at the issuer. The agent can prepare a checklist, but cannot issue, read or rotate the secret.',
    nextSteps: ['Assign renewal to the credential owner.', 'Rotate through the approved issuer and secret-management workflow.', 'Verify rollout and dependent authentication without logging secret values.'],
    confidence: 'Owner action required', runbook: 'Credential expiry', proposal: null
  }
];