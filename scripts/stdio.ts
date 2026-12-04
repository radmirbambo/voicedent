import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import manifest from "../voiceos.integration.json";
import fixtures from "../voiceos.integration.preview.json";
import type { ChartPayload } from "../src/card";

const requestOptions = { timeout: 5000 };
type ToolName = keyof typeof fixtures.tools;

export async function withDemoClient<T>(run: (demo: {
  client: () => Client;
  call: (name: ToolName, args?: Record<string, unknown>) => Promise<ChartPayload & { widget: ChartPayload["_voiceos_glance"]["blocks"][2] }>;
  restart: () => Promise<void>;
  stateFile: string;
}) => Promise<T>): Promise<T> {
  const temp = await mkdtemp(join(tmpdir(), "dental-voice-chart-"));
  const stateFile = join(temp, "state.json");
  let client: Client;

  async function connect() {
    client = new Client({ name: "dental-demo", version: "1.0.0" });
    await client.connect(new StdioClientTransport({
      command: manifest.runtime.command,
      args: manifest.runtime.args,
      cwd: fileURLToPath(new URL("../", import.meta.url)),
      stderr: "inherit",
      env: { DENTAL_VOICE_CHART_STATE_FILE: stateFile },
    }), requestOptions);
  }

  async function call(name: ToolName, args: Record<string, unknown> = fixtures.tools[name].args) {
    const result = await client.callTool({ name, arguments: args }, undefined, requestOptions);
    assert.ok(!result.isError, JSON.stringify(result.content));
    assert.ok(Array.isArray(result.content));
    const [content] = result.content;
    assert.equal(content?.type, "text");
    assert.equal(typeof content?.text, "string");
    const payload: ChartPayload = JSON.parse(content.text);
    const glance = payload._voiceos_glance;
    assert.deepEqual(glance.blocks.map(({ type }) => type), ["header", "keyValue", "widget"]);
    assert.equal(glance.blocks.length, fixtures.tools[name].expectedGlanceBlocks);
    assert.ok(JSON.stringify(glance).length <= 300_000);
    const widget = glance.blocks[2];
    assert.match(widget.html, /^<!doctype html>/i);
    assert.match(widget.html, /voiceos:resize/);
    assert.ok(widget.height >= 60 && widget.height <= 420);
    assert.ok(widget.label.length <= 60);
    assert.ok(JSON.stringify(widget.data).length <= 16_384);
    return { ...payload, widget };
  }

  try {
    await connect();
    return await run({ client: () => client, call, stateFile, restart: async () => {
      await client.close();
      await connect();
    } });
  } finally {
    try {
      await client?.close();
    } finally {
      await rm(temp, { recursive: true, force: true });
    }
  }
}
