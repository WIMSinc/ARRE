import {validateSnapshot} from "@shared/parcels";
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { Router } from "express";
import { z } from "zod";
import { lotDatasetSchema, type TwinProject } from "@shared/digital-twin";

const base = "/demos/willowbrook";
const directory = path.resolve(".arre-preview/willowbrook");
const assetFiles = ["model.glb", "plan.jpg"] as const;
const projectFact = z.object({ label: z.string(), value: z.string(), source: z.string() });
const metadataSchema = z.object({
  name: z.string(), location: z.string(), revision: z.string(),
  facts: z.array(projectFact), constraints: z.array(projectFact),
});

export function willowbrookDemoRouter() {
  const router = Router();
  router.use(base, (_req, res, next) => {
    res.set({ "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" });
    if (process.env.NODE_ENV !== "development" || process.env.ARRE_DEMO !== "1") {
      return res.status(404).json({ message: "Demo unavailable." });
    }
    next();
  });
  router.get(base, async (_req, res) => {
    try {
      const [rawData, rawMetadata] = await Promise.all([
        readFile(path.join(directory, "lots.json"), "utf8"),
        readFile(path.join(directory, "project.json"), "utf8"),
        ...assetFiles.map((file) => access(path.join(directory, file))),
      ]);
      const dataset = lotDatasetSchema.parse(JSON.parse(rawData));
      const counts = { rear: 0, front: 0, detached: 0 };
      dataset.lots.forEach((lot) => counts[lot.type]++);
      if (counts.rear !== 233 || counts.front !== 34 || counts.detached !== 24 ||
          dataset.lots.some(({ n }) => n > 291)) {
        throw new Error("Unexpected Willowbrook lot inventory");
      }
      const project: TwinProject = {
        ...metadataSchema.parse(JSON.parse(rawMetadata)), dataset,
        modelUrl: "/api" + base + "/model.glb", planUrl: "/api" + base + "/plan.jpg",
      };
      try {
        const refs = project.facts.find(f => f.label === "Parcel references")?.value;
        if (refs) project.parcels = validateSnapshot(JSON.parse(await readFile(path.join(directory,"parcels.json"),"utf8")), refs);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") console.warn("Skipping invalid private parcel snapshot");
      }
      res.json(project);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return res.status(404).json({ message: "Willowbrook assets have not been staged." });
      }
      console.error("Willowbrook inventory validation failed.");
      res.status(500).json({ message: "Willowbrook asset validation failed." });
    }
  });
  for (const file of assetFiles) {
    router.get(base + "/" + file, (_req, res) => {
      res.type(file === "model.glb" ? "model/gltf-binary" : "image/jpeg");
      res.sendFile(path.join(directory, file), (error) => {
        if (error && !res.headersSent) res.status(404).json({ message: "Demo asset unavailable." });
      });
    });
  }
  router.use(base, (_req, res) => res.status(404).json({ message: "Demo asset unavailable." }));
  return router;
}
