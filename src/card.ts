import manifest from "../voiceos.integration.json";
import { buildPlan } from "./domain";
import type { TreatmentPlan } from "./domain";
import { CHART_HEIGHT, PLAN_HEIGHT, renderChartHtml } from "./render";
import type { RenderOptions } from "./render";
import type { currentChart } from "./state";

interface HeaderBlock { type: "header"; title: string }
interface SummaryBlock { type: "keyValue"; pairs: [string, string][] }
interface WidgetBlock { type: "widget"; html: string; data: { highlight: number[] }; height: number; label: string }

type Snapshot = ReturnType<typeof currentChart>;

export interface ChartPayload {
  data: Pick<Snapshot, "patient" | "date" | "teeth" | "notes" | "highlight"> & { plan?: TreatmentPlan };
  _voiceos_glance: { blocks: [HeaderBlock, SummaryBlock, WidgetBlock] };
}

interface CardOptions extends Pick<RenderOptions, "includePlan" | "tool"> {
  detail?: [string, string];
}

export function chartPayload(
  state: Snapshot, title: string, { detail, includePlan = false, tool }: CardOptions = {},
): ChartPayload {
  const plan = includePlan ? buildPlan(state.teeth) : undefined;
  const pairs: [string, string][] = [["Пациент", state.patient || "Осмотр не начат"]];
  if (detail) pairs.push(detail);

  return {
    data: { ...state, ...(plan ? { plan } : {}) },
    _voiceos_glance: {
      blocks: [
        { type: "header", title },
        { type: "keyValue", pairs },
        {
          type: "widget",
          html: renderChartHtml(state, { highlight: state.highlight, includePlan, plan, tool }),
          data: { highlight: state.highlight },
          height: plan ? PLAN_HEIGHT : CHART_HEIGHT,
          label: plan ? "VoiceDent — формула и план лечения" : manifest.name,
        },
      ],
    },
  };
}

export function changedTeeth(highlight: readonly number[]): string {
  if (highlight.length === 0) return "Без изменений";
  return highlight.length <= 16 ? [...highlight].sort((a, b) => a - b).join(", ") : `${highlight.length} зубов`;
}
