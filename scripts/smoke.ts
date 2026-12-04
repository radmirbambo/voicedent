import assert from "node:assert/strict";
import manifest from "../voiceos.integration.json";
import fixtures from "../voiceos.integration.preview.json";
import { withDemoClient } from "./stdio";

await withDemoClient(async ({ client, call, restart }) => {
  assert.deepEqual(client().getServerVersion(), { name: manifest.id, version: manifest.version });

  const { tools } = await client().listTools();
  const names = tools.map(({ name }) => name).sort();
  assert.deepEqual(names, ["finish_visit", "get_chart", "mark_tooth", "start_patient", "undo_last"]);
  assert.deepEqual(names, manifest.tools.map(({ name }) => name).sort());
  assert.deepEqual(names, Object.keys(fixtures.tools).sort());
  for (const tool of tools) {
    const declared = manifest.tools.find(({ name }) => name === tool.name)!;
    assert.equal(tool.description, declared.description);
    assert.deepEqual(Object.keys(tool.inputSchema.properties ?? {}), Object.keys(declared.inputSchema.properties));
  }
  console.log(`✓ tools/list → ${names.join(", ")} совпадают с манифестом`);

  const patient = await call("start_patient");
  assert.equal(patient.patient, "Иванов");
  const marked = await call("mark_tooth");
  assert.deepEqual(marked.teeth, { 36: "caries", 46: "extraction" });
  assert.deepEqual(marked.last_changed, ["36", "46"]);
  assert.deepEqual(marked._voiceos_glance.blocks[1].data.teeth, marked.teeth);
  await call("mark_tooth", { teeth: [{ tooth: 18, status: "filling" }] });
  console.log("✓ start_patient → Иванов, mark_tooth → 36, 46, затем 18");

  await restart();
  const undone = await call("undo_last");
  assert.deepEqual(undone.teeth, marked.teeth);
  await call("mark_tooth", { teeth: [{ tooth: 18, status: "filling" }] });
  const shown = await call("get_chart");
  assert.equal(Object.keys(shown.teeth).length, 3);
  console.log("✓ рестарт сервера → карта на месте, undo_last → откат 18");

  const plan = await call("finish_visit");
  assert.deepEqual(plan.plan!.map((group) => group.label), ["Срочно", "Планово", "Наблюдение"]);
  assert.deepEqual(plan._voiceos_glance.blocks[1].data.plan, plan.plan);
  console.log("✓ finish_visit → Срочно 46, Планово 36, Наблюдение 18");

  const invalid = await client().callTool({ name: "mark_tooth", arguments: { teeth: [{ tooth: 19, status: "caries" }] } });
  assert.equal(invalid.isError, true);
  console.log("✓ зуб 19 → ошибка");
});
