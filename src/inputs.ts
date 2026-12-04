import { z } from "zod";
import { STATUS_LABELS } from "./domain";

export const inputs = {
  start_patient: z.strictObject({
    patient_name: z.string().trim().min(1).max(64).describe("Patient name as dictated by the dentist."),
  }),
  mark_teeth: z.strictObject({
    findings: z.array(z.strictObject({
      tooth: z.int().describe("Permanent FDI tooth number: quadrants 1–4, positions 1–8 (11–48)."),
      condition: z.enum(Object.keys(STATUS_LABELS) as (keyof typeof STATUS_LABELS)[]),
      note: z.string().trim().max(200).optional().describe("Optional dictated clinical note, up to 200 characters. An empty string clears the note."),
    })).min(1).max(32),
  }),
  show_chart: z.strictObject({}),
  treatment_plan: z.strictObject({}),
  undo_last: z.strictObject({}),
};

export type FindingInput = z.infer<typeof inputs.mark_teeth>["findings"][number];
