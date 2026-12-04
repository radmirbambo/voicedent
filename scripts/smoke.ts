import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import manifest from "../voiceos.integration.json";
import fixtures from "../voiceos.integration.preview.json";
import { JAWS } from "../src/domain";
import { withDemoClient } from "./stdio";

await withDemoClient(async ({ client, call, restart, stateFile }) => {
  assert.equal(manifest.id, "com.radmirlab.dental-voice-chart");
  assert.equal(manifest.name, "VoiceDent — голосовая зубная формула");
  assert.deepEqual(client().getServerVersion(), { name: manifest.id, version: manifest.version });
  console.log(`✓ initialize → ${manifest.id}`);

  const { tools } = await client().listTools();
  assert.deepEqual(tools.map(({ name }) => name).sort(), Object.keys(fixtures.tools).sort());
  assert.deepEqual(tools.map(({ name }) => name).sort(), manifest.tools.map(({ name }) => name).sort());
  for (const tool of tools) {
    const declaration = manifest.tools.find(({ name }) => name === tool.name)!;
    assert.equal(tool.description, declaration.description);
    assert.ok(!("confirmation" in declaration));
    const { $schema, ...inputSchema } = tool.inputSchema;
    assert.deepEqual(inputSchema, declaration.inputSchema);
  }
  console.log(`✓ tools/list → ${tools.length} инструментов`);

  const patient = await call("start_patient");
  assert.equal(patient.data.patient, "Иванов");
  assert.deepEqual(patient.data.teeth, {});
  const marked = await call("mark_teeth");
  const persisted = await readFile(stateFile, "utf8");
  assert.equal(Object.keys(JSON.parse(persisted).teeth).length, 4);
  assert.deepEqual(marked.data.teeth, { 18: "missing", 26: "root_canal", 36: "caries", 47: "filling" });
  assert.deepEqual([...marked.widget.html.matchAll(/data-tooth="(\d+)" data-new="true"/g)].map(([, tooth]) => +tooth).sort(), [18, 26, 36, 47]);
  assert.match(marked.widget.html, /mark_teeth · 4 находки/);
  console.log("✓ start_patient → Иванов, mark_teeth → 4 находки в state.json");

  await restart();
  const shown = await call("show_chart");
  assert.deepEqual(shown.data, marked.data);
  const plan = await call("treatment_plan");
  assert.ok(plan.data.plan);
  assert.equal(plan.data.plan.total, 61_000);
  assert.equal(plan.data.plan.items.length, 3);
  assert.match(plan.widget.html, /class="vdf-tool">treatment_plan</);
  assert.match(plan.widget.html, /Пульпит \/ эндо/);
  assert.equal((JSON.stringify(plan._voiceos_glance.blocks).match(/61\s000\s₽/g) ?? []).length, 1);
  for (const { widget } of [patient, marked, shown, plan]) {
    assert.ok(widget.html.includes("<h2>VoiceDent</h2>"));
    const numbers = [...widget.html.matchAll(/data-tooth="(\d+)"/g)].map(([, tooth]) => +tooth);
    assert.deepEqual(numbers, [...JAWS.upper, ...JAWS.lower]);
  }
  assert.ok([patient, marked, shown].every(({ widget }) => widget.height <= 300 && !widget.html.includes("<table")));
  assert.ok(plan.widget.height <= 420);
  console.log("✓ Reload → 4 находки сохранены, show_chart → 32 зуба, treatment_plan → 61 000 ₽");

  const invalid = await client().callTool({
    name: "mark_teeth",
    arguments: { findings: [{ tooth: 36, condition: "healthy" }, { tooth: 19, condition: "caries" }] },
  });
  assert.equal(invalid.isError, true);
  assert.match(JSON.stringify(invalid.content), /19.*FDI/);
  assert.equal(await readFile(stateFile, "utf8"), persisted);
  console.log("✓ Зуб 19 → понятная ошибка FDI, формула сохранена целиком");

  const added = await call("mark_teeth", { findings: [{ tooth: 37, condition: "caries" }] });
  assert.match(added.widget.html, /<strong>5<\/strong> находок/);
  const corrected = await call("undo_last");
  assert.match(corrected.widget.html, /<strong>4<\/strong> находки/);
  assert.deepEqual(corrected.data.teeth, marked.data.teeth);
  console.log("✓ mark_teeth → 5 находок, undo_last → 4 находки");

  const noteEdit = { findings: [{ tooth: 36, condition: "caries", note: "Контактная поверхность" }] };
  const noted = await call("mark_teeth", noteEdit);
  assert.equal(noted.data.notes[36], "Контактная поверхность");
  assert.match(noted.widget.html, /data-tooth="36" data-new="true"/);
  assert.deepEqual((await call("mark_teeth", noteEdit)).data.highlight, []);
  const undone = await call("undo_last");
  assert.deepEqual(undone.data.notes, {});
  assert.deepEqual(undone.data.highlight, [36]);
  assert.deepEqual(undone.data.teeth, marked.data.teeth);
  assert.deepEqual((await call("undo_last")).data.teeth, {});
  await call("mark_teeth");
  assert.deepEqual((await call("start_patient", { patient_name: "Петрова" })).data.teeth, {});
  assert.deepEqual((await call("undo_last")).data.teeth, marked.data.teeth);
  console.log("✓ undo_last → откат пакета и смены пациента");
});
