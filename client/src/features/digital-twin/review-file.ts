import { z } from "zod";
import { compactLots, parseLots } from "./phase.ts";
export function reviewFile(name: string, revision: string, ids: Set<number>) {
  const lot = z
    .number()
    .int()
    .refine((id) => ids.has(id));
  return z.object({
    format: z.literal("arre-review-v1"),
    project: z.literal(name),
    revision: z.literal(revision),
    inventory: z.literal(compactLots(ids)),
    phase: z
      .string()
      .max(1800)
      .refine((value) => parseLots(value, ids) !== null),
    notes: z.string().max(1600),
    comments: z
      .array(z.object({ lot, body: z.string().trim().min(1).max(500) }))
      .max(ids.size)
      .refine(
        (items) => new Set(items.map((c) => c.lot)).size === items.length,
      ),
  });
}
