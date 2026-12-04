export const JAWS = {
  upper: [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28],
  lower: [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38],
} as const;

export type ToothNumber = (typeof JAWS)[keyof typeof JAWS][number];

export const STATUS_LABELS = {
  healthy: "Здоров",
  caries: "Кариес",
  filling: "Пломба",
  crown: "Коронка",
  root_canal: "Нужна эндодонтия",
  missing: "Отсутствует",
  implant: "Имплант",
  extraction_needed: "К удалению",
} as const;

export type ToothStatus = keyof typeof STATUS_LABELS;
export type Chart = Readonly<Partial<Record<ToothNumber, ToothStatus>>>;

export interface ChartState {
  patient: string;
  /** Дата осмотра в формате YYYY-MM-DD. */
  date: string;
  teeth: Chart;
}

// Демонстрационное допущение для хакатона. Цены указаны в рублях.
export const PRICE_LIST = {
  caries_treatment: { label: "Лечение кариеса", price: 6500 },
  filling: { label: "Пломба", price: 4500 },
  root_canal: { label: "Эндодонтия", price: 12500 },
  crown: { label: "Коронка", price: 22000 },
  extraction: { label: "Удаление", price: 5000 },
  implant: { label: "Установка импланта", price: 42000 },
  cleaning: { label: "Проф. гигиена", price: 5500 },
} as const;

export type Procedure = keyof typeof PRICE_LIST;

export interface PlanItem {
  tooth: ToothNumber;
  procedure: Procedure;
  label: string;
  price: number;
}

export interface TreatmentPlan {
  items: PlanItem[];
  total: number;
}

const teeth: readonly ToothNumber[] = [...JAWS.upper, ...JAWS.lower].sort((a, b) => a - b);
const toothNumbers: ReadonlySet<number> = new Set(teeth);

// Правила демо. Установленные пломбы, коронки и импланты описывают текущее состояние.
const planRules = [
  ["extraction_needed", "extraction"],
  ["root_canal", "root_canal"],
  ["caries", "caries_treatment"],
  ["missing", "implant"],
] as const satisfies readonly (readonly [ToothStatus, Procedure])[];

/** Принимает номер или его десятичную запись. Для остальных значений бросает RangeError. */
export function parseTooth(value: unknown): ToothNumber {
  const number = typeof value === "string" && /^[1-4][1-8]$/.test(value.trim())
    ? Number(value.trim())
    : value;
  if (typeof number === "number" && toothNumbers.has(number)) return number as ToothNumber;
  throw new RangeError("Ожидается номер постоянного зуба в системе FDI");
}

/** Порядок позиций в items совпадает с порядком выполнения процедур в демо. */
export function buildPlan(chart: Chart): TreatmentPlan {
  const items = planRules.flatMap(([status, procedure]) =>
    teeth.filter((tooth) => chart[tooth] === status)
      .map((tooth) => ({ tooth, procedure, ...PRICE_LIST[procedure] })),
  );
  return { items, total: items.reduce((total, item) => total + item.price, 0) };
}
