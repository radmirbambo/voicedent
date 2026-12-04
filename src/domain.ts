import treatments from "../data/treatments.json";

export const JAWS = {
  upper: [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28],
  lower: [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38],
} as const;

export type ToothNumber = (typeof JAWS)[keyof typeof JAWS][number];

export const STATUSES = ["healthy", "caries", "filling", "crown", "pulpitis", "extraction", "missing"] as const;
export type ToothStatus = (typeof STATUSES)[number];

export const URGENCY_ORDER = ["urgent", "planned", "watch"] as const;
export type Urgency = (typeof URGENCY_ORDER)[number];

export interface StatusInfo {
  label: string;
  urgency: Urgency | null;
  procedure: string | null;
  synonyms: string[];
}

export const STATUS_INFO = treatments.statuses as Record<ToothStatus, StatusInfo>;
export const URGENCY_LABELS = treatments.urgency as Record<Urgency, string>;

/** Общий формат данных: его пишет сервер и читают схема и карточка плана. */
export interface ChartSnapshot {
  patient: string;
  teeth: Record<string, ToothStatus>;
  notes: Record<string, string>;
  last_changed: string[];
}

export interface HistoryEntry extends ChartSnapshot {
  action: string;
  at: string;
}

export interface Chart extends ChartSnapshot {
  history: HistoryEntry[];
}

export interface PlanItem {
  tooth: string;
  status: ToothStatus;
  label: string;
  procedure: string;
  note?: string;
}

export interface PlanGroup {
  urgency: Urgency;
  label: string;
  items: PlanItem[];
}

const toothNumbers: ReadonlySet<number> = new Set([...JAWS.upper, ...JAWS.lower]);

export function parseTooth(value: unknown): string {
  const number = typeof value === "string" ? Number(value.trim()) : value;
  if (typeof number === "number" && toothNumbers.has(number)) return String(number);
  throw new RangeError(`Зуб ${String(value)} вне нумерации FDI. Допустимы 11–18, 21–28, 31–38, 41–48.`);
}

/** Группы идут по срочности: «Срочно» сверху, пустые группы не попадают в план. */
export function buildPlan(chart: Pick<ChartSnapshot, "teeth" | "notes">): PlanGroup[] {
  const sorted = Object.entries(chart.teeth).sort(([a], [b]) => Number(a) - Number(b));
  return URGENCY_ORDER.map((urgency) => ({
    urgency,
    label: URGENCY_LABELS[urgency],
    items: sorted
      .filter(([, status]) => STATUS_INFO[status].urgency === urgency)
      .map(([tooth, status]) => ({
        tooth,
        status,
        label: STATUS_INFO[status].label,
        procedure: STATUS_INFO[status].procedure!,
        ...(chart.notes[tooth] ? { note: chart.notes[tooth] } : {}),
      })),
  })).filter((group) => group.items.length > 0);
}
