import { z } from "zod";

export const lotCategories = {
  rear: "Rear-load attached",
  front: "Front-load attached",
  detached: "Detached",
} as const;

const lotSchema = z.object({
  n: z.number().int().positive(),
  type: z.enum(["rear", "front", "detached"]),
  x: z.number().finite(), y: z.number().finite(), a: z.number().finite(),
  w: z.number().positive().finite(), d: z.number().positive().finite(), h: z.number().positive().finite(),
});

export const lotDatasetSchema = z.object({
  coordinate_system: z.string(), source: z.string(), assumptions: z.string(),
  lots: z.array(lotSchema).refine((lots) => new Set(lots.map(({ n }) => n)).size === lots.length, "Duplicate lot IDs"),
});

export type TwinLot = z.infer<typeof lotSchema>;
export type LotCategory = TwinLot["type"];
export type TwinDataset = z.infer<typeof lotDatasetSchema>;
export type ProjectFact = { label: string; value: string; source: string };
export type TwinProject = {
  parcels?: import("./parcels").ParcelSnapshot;
  name: string; location: string; revision: string;
  modelUrl: string; planUrl: string;
  dataset: TwinDataset;
  facts: ProjectFact[];
  constraints: ProjectFact[];
};
