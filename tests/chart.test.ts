import { expect, test } from "bun:test";
import { buildPlan, parseTooth } from "../src/domain";
import { renderChartHtml } from "../src/render";
import type { ChartState } from "../src/domain";

const state: ChartState = {
  patient: "Иванов И.",
  date: "2026-12-04",
  teeth: { 11: "crown", 18: "missing", 26: "root_canal", 36: "caries", 47: "filling" },
};

test("демосмета ставит эндодонтию перед кариесом и протезированием", () => {
  const plan = buildPlan(state.teeth);
  expect(plan.items.map(({ tooth, procedure, price }) => [tooth, procedure, price])).toEqual([
    [26, "root_canal", 12500],
    [36, "caries_treatment", 6500],
    [18, "implant", 42000],
  ]);
  expect(plan.total).toBe(61000);
  expect(buildPlan({ ...state.teeth, 48: "extraction_needed" }).items[0]?.tooth).toBe(48);
});

test("parseTooth принимает FDI и отклоняет невалидные номера", () => {
  expect(parseTooth(" 36 ")).toBe(36);
  expect(parseTooth(48)).toBe(48);
  for (const invalid of [19, 20, 49, 51, 36.1, NaN, "036", "36x", "3e1", null]) {
    expect(() => parseTooth(invalid)).toThrow(RangeError);
  }
});

test("виджет показывает 32 зуба по челюстям и выделяет только изменённые", () => {
  const html = renderChartHtml(state, { highlight: [36, 47] });
  expect([...html.matchAll(/data-tooth="(\d+)"/g)].map((match) => Number(match[1]))).toEqual([
    18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28,
    48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38,
  ]);
  expect([...html.matchAll(/data-tooth="(\d+)" data-new="true"/g)].map((match) => match[1]))
    .toEqual(["47", "36"]);
  expect(html).toContain("Иванов И.");
  expect(html).toMatch(/61\s000\s₽/);
});

test("виджет экранирует пользовательский текст и показывает пустой план", () => {
  const html = renderChartHtml({ ...state, patient: "<img src=x>", teeth: {} });
  expect(html).not.toContain("<img");
  expect(html).toContain("&lt;img src=x&gt;");
  expect(html).toContain("Процедуры не добавлены");
});
