import { beforeEach, expect, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.VOICEDENT_STATE_FILE = join(mkdtempSync(join(tmpdir(), "voicedent-")), "state.json");
const { getChart, markTooth, startPatient, undoLast } = await import("../src/state");
const { buildPlan, parseTooth } = await import("../src/domain");
const { renderChartHtml, renderPlanHtml } = await import("../src/render");

beforeEach(() => { startPatient("Иванов"); });

test("mark_tooth пишет два зуба одним вызовом в общий формат", () => {
  const chart = markTooth([{ tooth: 36, status: "caries" }, { tooth: 46, status: "extraction" }]);
  expect(chart.patient).toBe("Иванов");
  expect(chart.teeth).toEqual({ 36: "caries", 46: "extraction" });
  expect(chart.last_changed).toEqual(["36", "46"]);
  expect(chart.history.at(-1)!.action).toBe("mark_tooth");
});

test("undo_last откатывает последнюю правку", () => {
  markTooth([{ tooth: 36, status: "caries" }, { tooth: 46, status: "extraction" }]);
  markTooth([{ tooth: 18, status: "filling" }]);
  const undone = undoLast();
  expect(undone.teeth).toEqual({ 36: "caries", 46: "extraction" });
  expect(undone.last_changed).toEqual(["36", "46"]);
  expect(getChart().teeth).toEqual(undone.teeth);
});

test("finish_visit сортирует план по срочности", () => {
  const chart = markTooth([
    { tooth: 18, status: "filling" }, { tooth: 36, status: "caries" },
    { tooth: 46, status: "extraction" }, { tooth: 11, status: "pulpitis" }, { tooth: 21, status: "crown" },
    { tooth: 38, status: "missing" },
  ]);
  const plan = buildPlan(chart);
  expect(plan.map((group) => group.label)).toEqual(["Срочно", "Планово", "Наблюдение"]);
  expect(plan[0].items.map((item) => item.tooth)).toEqual(["11", "46"]);
  expect(plan[1].items.map((item) => item.tooth)).toEqual(["36"]);
  expect(plan[2].items.map((item) => item.tooth)).toEqual(["18", "21"]);
});

test("номер вне FDI отклоняется", () => {
  expect(() => parseTooth(19)).toThrow(RangeError);
  expect(parseTooth("36")).toBe("36");
  expect(() => markTooth([{ tooth: 19, status: "caries" }])).toThrow(/19/);
});

test("рендер: 32 зуба, одно кольцо, группы плана", () => {
  const chart = markTooth([{ tooth: 36, status: "caries" }, { tooth: 46, status: "extraction" }]);
  const html = renderChartHtml(chart);
  expect([...html.matchAll(/data-tooth="/g)].length).toBe(32);
  expect([...html.matchAll(/class="ring"/g)].length).toBe(1);
  expect(html).toMatch(/data-tooth="46" data-s="extraction"[^>]*><span class="shape last">/);
  const plan = renderPlanHtml(chart, buildPlan(chart));
  expect(plan.indexOf("Срочно")).toBeLessThan(plan.indexOf("Планово"));
  expect(plan).toContain("✓ Сохранено в карту");
});
