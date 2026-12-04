import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { parseTooth } from "./domain";
import type { Chart, ChartSnapshot, ToothStatus } from "./domain";
import type { ToothInput } from "./inputs";

export class ChartError extends Error {}

const HISTORY_LIMIT = 20;
const stateFile = process.env.VOICEDENT_STATE_FILE ?? join(homedir(), ".voicedent", "state.json");

function blank(patient = ""): Chart {
  return { patient, teeth: {}, notes: {}, last_changed: [], history: [] };
}

function load(): Chart {
  try {
    const saved = JSON.parse(readFileSync(stateFile, "utf8"));
    return { ...blank(), ...saved };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return blank();
    throw new ChartError("Не удалось прочитать локальный файл карты.");
  }
}

function save(chart: Chart): Chart {
  const tempFile = `${stateFile}.${randomUUID()}.tmp`;
  try {
    mkdirSync(dirname(stateFile), { recursive: true, mode: 0o700 });
    writeFileSync(tempFile, JSON.stringify(chart, null, 2) + "\n", { mode: 0o600, flag: "wx" });
    renameSync(tempFile, stateFile);
  } catch {
    throw new ChartError("Не удалось сохранить карту в локальный файл.");
  } finally {
    try { rmSync(tempFile, { force: true }); } catch { /* ошибку выше уже вернули */ }
  }
  return chart;
}

function snapshot({ patient, teeth, notes, last_changed }: ChartSnapshot): ChartSnapshot {
  return { patient, teeth, notes, last_changed };
}

function commit(current: Chart, next: ChartSnapshot, action: string): Chart {
  const entry = { action, at: new Date().toISOString(), ...snapshot(current) };
  return save({ ...next, history: [...current.history, entry].slice(-HISTORY_LIMIT) });
}

export function startPatient(name?: string): Chart {
  const current = load();
  return commit(current, blank(name?.trim() || "Без имени"), "start_patient");
}

export function markTooth(input: ToothInput[]): Chart {
  const validated = input.map(({ tooth, ...rest }) => {
    try {
      return { tooth: parseTooth(tooth), ...rest };
    } catch (error) {
      if (error instanceof RangeError) throw new ChartError(error.message);
      throw error;
    }
  });

  const current = load();
  if (!current.patient) throw new ChartError("Сначала начните приём. Например, «Новый пациент, Иванов».");
  const teeth: Record<string, ToothStatus> = { ...current.teeth };
  const notes = { ...current.notes };
  for (const { tooth, status, note } of validated) {
    if (status === "healthy") delete teeth[tooth];
    else teeth[tooth] = status;
    if (note === undefined) continue;
    if (note) notes[tooth] = note;
    else delete notes[tooth];
  }
  const last_changed = [...new Set(validated.map(({ tooth }) => tooth))];
  return commit(current, { patient: current.patient, teeth, notes, last_changed }, "mark_tooth");
}

export function getChart(): Chart {
  return load();
}

export function undoLast(): Chart {
  const current = load();
  const previous = current.history.at(-1);
  if (!previous) throw new ChartError("Отменять пока нечего.");
  return save({ ...snapshot(previous), history: current.history.slice(0, -1) });
}
