import { z } from "zod";

const vector = z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]);

export const sceneDetailsSchema = z.object({
  title: z.string().trim().min(1).max(120),
  viewpoint: z.object({ position: vector, target: vector }).nullable(),
  hotspots: z.array(z.object({
    label: z.string().trim().min(1).max(80),
    position: vector,
  })).max(30),
});

export const modelRequestSchema = z.object({
  source: z.enum(["blueprint", "bim", "scan", "site", "other"]),
  brief: z.string().trim().min(10).max(2000),
});

export const modelSources = {
  blueprint: "Blueprint or floor plan",
  bim: "Revit or BIM",
  scan: "LiDAR scan or point cloud",
  site: "Site or map reference",
  other: "Other source",
} as const;

export const maxModelBytes = 25 * 1024 * 1024;

export type Vector = z.infer<typeof vector>;
export type SceneDetails = z.infer<typeof sceneDetailsSchema>;
export type ModelRequest = z.infer<typeof modelRequestSchema> & { id: number; createdAt: string };

export type SceneManifest = SceneDetails & {
  schemaVersion: 1;
  revision: number;
  propertyId: number;
  coordinates: { units: "meters"; upAxis: "Y"; handedness: "right" };
  model: { name: string; format: "glb"; sha256: string; url: string };
};

export type SceneWorkspace = {
  draft: SceneManifest | null;
  published: SceneManifest | null;
  requests: ModelRequest[];
};
