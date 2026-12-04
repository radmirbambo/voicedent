import { z } from "zod";
import { STATUSES } from "./domain";

export const inputs = {
  start_patient: z.strictObject({
    name: z.string().trim().max(64).optional(),
  }),
  mark_tooth: z.strictObject({
    teeth: z.array(z.strictObject({
      tooth: z.number().int().min(11).max(48),
      status: z.enum(STATUSES),
      note: z.string().trim().max(200).optional(),
    })).min(1).max(32),
  }),
  get_chart: z.strictObject({}),
  undo_last: z.strictObject({}),
  finish_visit: z.strictObject({}),
};

export type ToothInput = z.infer<typeof inputs.mark_tooth>["teeth"][number];
