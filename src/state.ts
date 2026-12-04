import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { JAWS, parseTooth } from "./domain";
import type { ChartState, ToothNumber, ToothStatus } from "./domain";
import type { FindingInput } from "./inputs";

export class ChartError extends Error {}

type Notes = Partial<Record<ToothNumber, string>>;

interface Snapshot extends ChartState {
  notes: Notes;
  highlight: ToothNumber[];
}

interface SavedChart extends Snapshot {
  history: Snapshot[];
}

const stateFile = process.env.DENTAL_VOICE_CHART_STATE_FILE ?? join(homedir(), ".dental-voice-chart", "state.json");
const dateFormat = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short" });

function blankChart(patient = ""): Snapshot {
  return { patient, date: dateFormat.format(new Date()), teeth: {}, notes: {}, highlight: [] };
}

function load(): SavedChart {
  try {
    return JSON.parse(readFileSync(stateFile, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { ...blankChart(), history: [] };
    throw new ChartError("Не удалось прочитать локальный файл зубной формулы.");
  }
}

function save(chart: SavedChart): Snapshot {
  const tempFile = `${stateFile}.${randomUUID()}.tmp`;
  try {
    mkdirSync(dirname(stateFile), { recursive: true, mode: 0o700 });
    writeFileSync(tempFile, JSON.stringify(chart, null, 2) + "\n", { mode: 0o600, flag: "wx" });
    renameSync(tempFile, stateFile);
  } catch {
    throw new ChartError("Не удалось сохранить зубную формулу в локальный файл.");
  } finally {
    try { rmSync(tempFile, { force: true }); } catch { /* The original error is returned to the caller. */ }
  }
  const { history, ...current } = chart;
  return current;
}

// A read, edit and atomic rename happen in one synchronous turn of the MCP server.
function update(edit: (current: Snapshot) => Snapshot): Snapshot {
  const { history, ...current } = load();
  const next = edit(current);
  if (next === current) return { ...current, highlight: [] };
  return save({ ...next, history: [...history.slice(-19), current] });
}

export function startPatient(name: string): Snapshot {
  return update(() => blankChart(name));
}

export function markTeeth(findings: FindingInput[]): Snapshot {
  const validated = findings.map(({ tooth, ...finding }) => {
    try {
      return { tooth: parseTooth(tooth), ...finding };
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      throw new ChartError(`Зуб ${tooth} вне нумерации FDI. Допустимы 11–18, 21–28, 31–38, 41–48.`);
    }
  });

  return update((current) => {
    if (!current.patient) throw new ChartError("Сначала назовите пациента. Например, «Новый пациент Иванов».");
    const teeth: Partial<Record<ToothNumber, ToothStatus>> = { ...current.teeth };
    const notes = { ...current.notes };
    for (const { tooth, condition, note } of validated) {
      teeth[tooth] = condition;
      if (note === undefined) continue;
      if (note) notes[tooth] = note;
      else delete notes[tooth];
    }
    const touched = [...new Set(validated.map(({ tooth }) => tooth))];
    const highlight = touched.filter((tooth) => teeth[tooth] !== current.teeth[tooth] || notes[tooth] !== current.notes[tooth]);
    return highlight.length ? { ...current, teeth, notes, highlight } : current;
  });
}

export function currentChart(): Snapshot {
  const { history, ...current } = load();
  return current;
}

export function undoLast(): Snapshot {
  const { history, ...current } = load();
  const previous = history.pop();
  if (!previous) throw new ChartError("В истории пока нет изменений для отмены.");
  const highlight = previous.patient === current.patient
    ? [...JAWS.upper, ...JAWS.lower].filter((tooth) =>
      previous.teeth[tooth] !== current.teeth[tooth] || previous.notes[tooth] !== current.notes[tooth])
    : previous.highlight;
  return save({ ...previous, highlight, history });
}
