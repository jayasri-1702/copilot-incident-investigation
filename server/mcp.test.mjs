import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

test('real MCP stdio client discovers and calls only read-only tools', { timeout: 15000 }, async () => {
  const transport = new StdioClientTransport({ command: process.execPath, args: [fileURLToPath(new URL('./mcp.mjs', import.meta.url))] });
  const client = new Client({ name: 'signaldesk-test', version: '1.0.0' });
  try {
    await client.connect(transport);
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map(tool => tool.name).sort(), ['get_incident_evidence', 'get_runbook', 'list_incidents']);
    assert.ok(tools.every(tool => tool.annotations.readOnlyHint && !tool.annotations.destructiveHint));
    const evidence = await client.callTool({ name: 'get_incident_evidence', arguments: { incidentId: 'INC-1042' } });
    const text = evidence.content[0].text;
    assert.match(text, /DD-01/);
    assert.match(text, /REDACTED/);
    assert.ok(!text.includes('demo-secret-not-a-real-token'));
    const book = await client.callTool({ name: 'get_runbook', arguments: { incidentId: 'INC-1043' } });
    assert.equal(JSON.parse(book.content[0].text).allowedProposal, null);
    const invalid = await client.callTool({ name: 'get_incident_evidence', arguments: { incidentId: '../secrets' } });
    assert.equal(invalid.isError, true);
  } finally {
    await client.close();
  }
});