import { buildPlan } from "./domain";
import type { Chart, ChartSnapshot, PlanGroup } from "./domain";
import { CHART_HEIGHT, planHeight, renderChartHtml, renderPlanHtml } from "./render";

interface HeaderBlock { type: "header"; title: string }
interface WidgetBlock { type: "widget"; html: string; data: ChartSnapshot & { plan?: PlanGroup[] }; height: number; label: string }

export interface ChartPayload extends Chart {
  plan?: PlanGroup[];
  _voiceos_glance: { blocks: [HeaderBlock, WidgetBlock] };
}

function shared({ patient, teeth, notes, last_changed }: Chart): ChartSnapshot {
  return { patient, teeth, notes, last_changed };
}

export function chartPayload(chart: Chart, title: string): ChartPayload {
  return {
    ...chart,
    _voiceos_glance: {
      blocks: [
        { type: "header", title },
        { type: "widget", html: renderChartHtml(chart), data: shared(chart), height: CHART_HEIGHT, label: "VoiceDent · схема зубов" },
      ],
    },
  };
}

export function planPayload(chart: Chart): ChartPayload {
  const plan = buildPlan(chart);
  return {
    ...chart,
    plan,
    _voiceos_glance: {
      blocks: [
        { type: "header", title: "Приём завершён" },
        { type: "widget", html: renderPlanHtml(chart, plan), data: { ...shared(chart), plan }, height: planHeight(plan), label: "VoiceDent · план лечения" },
      ],
    },
  };
}
