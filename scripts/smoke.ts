import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import manifest from "../voiceos.integration.json";
import preview from "../voiceos.integration.preview.json";

assert.equal(manifest.schemaVersion, 1);
assert.equal(preview.schemaVersion, 1);
assert.equal(manifest.runtime.kind, "local-mcp");
const transport = new StdioClientTransport({
  command: manifest.runtime.command,
  args: manifest.runtime.args,
  cwd: fileURLToPath(new URL("../", import.meta.url)),
  stderr: "inherit",
});
const client = new Client({ name: "voiceos-smoke", version: "1.0.0" });
const requestOptions = { timeout: 5000 };

try {
  await client.connect(transport, requestOptions);
  assert.deepEqual(client.getServerVersion(), { name: manifest.id, version: manifest.version });
  console.log(`✓ initialize → ${manifest.id} ${manifest.version}`);

  const { tools } = await client.listTools(undefined, requestOptions);
  const names = tools.map(({ name }) => name).sort();
  assert.deepEqual(names, manifest.tools.map(({ name }) => name).sort());
  assert.deepEqual(names, Object.keys(preview.tools).sort());
  for (const tool of tools) {
    const declaration = manifest.tools.find(({ name }) => name === tool.name)!;
    assert.equal(tool.description, declaration.description);
    assert.ok(tool.description?.trim());
    for (const [key, value] of Object.entries(declaration.inputSchema)) {
      assert.deepEqual(tool.inputSchema[key as keyof typeof tool.inputSchema], value);
    }
  }
  console.log(`✓ tools/list → ${names.join(", ")}`);

  const { add_note, show_board } = preview.tools;
  const added = await call("add_note", add_note);
  assert.equal(added.added, add_note.args.text);
  assert.equal(added.total, 1);
  assert.deepEqual(added._voiceos_glance.blocks.map((block: { type: string }) => block.type), [
    "header", "keyValue",
  ]);
  assert.deepEqual(added._voiceos_glance.blocks[1].pairs[0], ["Заметка", add_note.args.text]);
  console.log(`✓ tools/call add_note → header + keyValue · «${added.added}»`);

  const board = await call("show_board", show_board);
  assert.equal(board.total, 1);
  assert.deepEqual(board.notes, [added.added]);
  const [widget] = board._voiceos_glance.blocks;
  assert.equal(widget.type, "widget");
  assert.match(widget.html, /^<!doctype html>/i);
  assert.match(widget.html, /voiceos:init/);
  assert.ok(widget.html.length <= 300_000);
  assert.ok(widget.height >= 60 && widget.height <= 420);
  assert.ok(widget.label.length <= 60);
  assert.deepEqual(widget.data, { total: 1, notes: [added.added] });
  assert.ok(JSON.stringify(widget.data).length <= 16_384);
  console.log(`✓ tools/call show_board → HTML widget · ${board.notes.length} заметка на доске`);
} finally {
  await client.close();
}

async function call(
  name: string,
  fixture: { args: Record<string, unknown>; expectedGlanceBlocks: number },
) {
  const result = await client.callTool({ name, arguments: fixture.args }, undefined, requestOptions);
  assert.ok(!result.isError, JSON.stringify(result.content));
  assert.ok(Array.isArray(result.content));
  const [content] = result.content;
  assert.equal(content?.type, "text");
  assert.equal(typeof content?.text, "string");
  const payload = JSON.parse(content.text);
  const glance = payload._voiceos_glance;
  assert.ok(Array.isArray(glance?.blocks));
  assert.equal(glance.blocks.length, fixture.expectedGlanceBlocks);
  assert.ok(glance.blocks.length >= 1 && glance.blocks.length <= 3);
  const limit = glance.blocks.some(({ type }: { type: string }) => type === "widget") ? 300_000 : 32_000;
  assert.ok(JSON.stringify(glance).length <= limit);
  return payload;
}
