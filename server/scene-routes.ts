import { createHash, randomUUID } from "node:crypto";
import { mkdir, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import express, { type ErrorRequestHandler, type RequestHandler } from "express";
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { propertyScenes, sceneModelRequests } from "@shared/schema";
import { maxModelBytes, modelRequestSchema, sceneDetailsSchema, type SceneManifest } from "@shared/scene";
import { db } from "./db";
import { storage } from "./storage";

const directory = path.resolve(".arre-preview", "models");
const glbType = "model/gltf-binary";
const revisionSchema = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);

function isEmbeddedGlb(file: Buffer): boolean {
  if (file.length < 20 || file.readUInt32LE(0) !== 0x46546c67 ||
      file.readUInt32LE(4) !== 2 || file.readUInt32LE(8) !== file.length ||
      file.readUInt32LE(16) !== 0x4e4f534a) return false;

  const jsonLength = file.readUInt32LE(12);
  const jsonEnd = 20 + jsonLength;
  if (jsonLength % 4 !== 0 || jsonEnd > file.length) return false;
  if (jsonEnd !== file.length && (jsonEnd + 8 > file.length ||
      file.readUInt32LE(jsonEnd + 4) !== 0x004e4942 ||
      jsonEnd + 8 + file.readUInt32LE(jsonEnd) !== file.length)) return false;

  try {
    const document = JSON.parse(file.toString("utf8", 20, jsonEnd));
    return document?.asset?.version === "2.0" &&
      Array.isArray(document.meshes) && document.meshes.length > 0 &&
      ["buffers", "images"].every((key) => document[key] === undefined ||
        (Array.isArray(document[key]) && document[key].every((entry: unknown) =>
          typeof entry === "object" && entry !== null && !("uri" in entry))));
  } catch {
    return false;
  }
}

function handle(handler: (
  propertyId: number, req: Parameters<RequestHandler>[0], res: Parameters<RequestHandler>[1]
) => Promise<unknown>): RequestHandler {
  return (req, res, next) => {
    const propertyId = Number(req.params.id);
    if (!Number.isInteger(propertyId) || propertyId < 1 || propertyId > 2147483647) {
      res.status(400).json({ message: "Invalid property ID." });
      return;
    }
    storage.getProperty(propertyId).then((property) => {
      if (property?.userId !== 1) return res.status(404).json({ message: "Property not found." });
      return handler(propertyId, req, res);
    }).catch(next);
  };
}

export function sceneRouter() {
  const router = express.Router();
  router.use("/properties/:id/scene", (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (process.env.NODE_ENV === "development" && process.env.ARRE_DEMO === "1") return next();
    return res.status(404).json({ message: "Scene Studio is available in the demo workspace." });
  });

  router.get("/properties/:id/scene", handle(async (id, _req, res) => {
    const [scenes, requests] = await Promise.all([
      db.select().from(propertyScenes).where(eq(propertyScenes.propertyId, id)),
      db.select().from(sceneModelRequests).where(eq(sceneModelRequests.propertyId, id))
        .orderBy(desc(sceneModelRequests.id)),
    ]);
    res.json({ draft: scenes[0]?.draft ?? null, published: scenes[0]?.published ?? null, requests });
  }));

  router.post("/properties/:id/scene/model", express.raw({ type: glbType, limit: maxModelBytes }), handle(async (id, req, res) => {
    const name = z.string().trim().min(1).max(150).regex(/\.glb$/i).safeParse(req.query.name);
    const expected = z.string().regex(/^\d+$/).transform(Number).pipe(revisionSchema).safeParse(req.query.revision);
    if (!name.success || !expected.success || !Buffer.isBuffer(req.body) || !isEmbeddedGlb(req.body)) {
      return res.status(400).json({ message: "Choose a self-contained glTF 2.0 .glb file with a mesh (25 MB maximum)." });
    }

    const hash = createHash("sha256").update(req.body).digest("hex");
    const draft: SceneManifest = {
      schemaVersion: 1,
      revision: expected.data + 1,
      propertyId: id,
      title: name.data.slice(0, -4).trim().slice(0, 120) || "Property scene",
      coordinates: { units: "meters", upAxis: "Y", handedness: "right" },
      model: { name: name.data, format: "glb", sha256: hash, url: `/api/properties/${id}/scene/model/${hash}` },
      viewpoint: null,
      hotspots: [],
    };

    await mkdir(directory, { recursive: true, mode: 0o700 });
    const temporary = path.join(directory, randomUUID());
    try {
      await writeFile(temporary, req.body, { flag: "wx", mode: 0o600 });
      await rename(temporary, path.join(directory, hash + ".glb"));
    } finally {
      await unlink(temporary).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== "ENOENT") throw error;
      });
    }

    const [saved] = expected.data === 0
      ? await db.insert(propertyScenes).values({ propertyId: id, draft }).onConflictDoNothing().returning()
      : await db.update(propertyScenes).set({ draft }).where(and(
          eq(propertyScenes.propertyId, id),
          sql`${propertyScenes.draft}->>'revision' = ${String(expected.data)}`,
        )).returning();
    if (!saved) return res.status(409).json({ message: "The draft changed. Reload it and try again." });
    return res.status(201).json(saved.draft);
  }));

  router.get("/properties/:id/scene/model/:hash", handle(async (id, req, res) => {
    const [scene] = await db.select().from(propertyScenes).where(eq(propertyScenes.propertyId, id));
    const hash = req.params.hash;
    if (!/^[a-f0-9]{64}$/.test(hash) ||
        (scene?.draft.model.sha256 !== hash && scene?.published?.model.sha256 !== hash)) {
      return res.status(404).json({ message: "Model not found." });
    }
    res.type(glbType).set("X-Content-Type-Options", "nosniff").sendFile(path.join(directory, hash + ".glb"));
  }));

  router.put("/properties/:id/scene/draft", handle(async (id, req, res) => {
    const body = sceneDetailsSchema.extend({ revision: revisionSchema }).safeParse(req.body);
    if (!body.success) return res.status(400).json({ message: "Check the scene title, viewpoint and hotspot labels." });
    const { revision, ...details } = body.data;
    const [saved] = await db.update(propertyScenes).set({
      draft: sql`${propertyScenes.draft} || ${JSON.stringify({ ...details, revision: revision + 1 })}::jsonb`,
    }).where(and(eq(propertyScenes.propertyId, id),
      sql`${propertyScenes.draft}->>'revision' = ${String(revision)}`)).returning();
    if (!saved) return res.status(409).json({ message: "The draft changed. Reload it and try again." });
    return res.json(saved.draft);
  }));

  router.post("/properties/:id/scene/publish", handle(async (id, req, res) => {
    const revision = revisionSchema.safeParse(req.body?.revision);
    if (!revision.success) return res.status(400).json({ message: "A saved draft is required." });
    const [saved] = await db.update(propertyScenes).set({ published: sql`${propertyScenes.draft}` })
      .where(and(eq(propertyScenes.propertyId, id),
        sql`${propertyScenes.draft}->>'revision' = ${String(revision.data)}`)).returning();
    if (!saved) return res.status(409).json({ message: "The draft changed. Reload it and try again." });
    return res.json(saved.published);
  }));

  router.get("/properties/:id/scene/manifest", handle(async (id, _req, res) => {
    const [scene] = await db.select({ published: propertyScenes.published }).from(propertyScenes)
      .where(eq(propertyScenes.propertyId, id));
    if (!scene?.published) return res.status(404).json({ message: "This property has no published scene." });
    return res.json(scene.published);
  }));

  router.post("/properties/:id/scene/requests", handle(async (id, req, res) => {
    const body = modelRequestSchema.safeParse(req.body);
    if (!body.success) return res.status(400).json({ message: "Choose a source and enter 10–2,000 characters for the brief." });
    const [request] = await db.insert(sceneModelRequests).values({ propertyId: id, ...body.data }).returning();
    return res.status(201).json(request);
  }));

  const onError: ErrorRequestHandler = (err, _req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.status === 413) return res.status(413).json({ message: "The model exceeds 25 MB." });
    if (err.status === 404) return res.status(404).json({ message: "Model file not found." });
    if (err.status === 400 || err.status === 415) return res.status(err.status).json({ message: "Invalid scene request." });
    console.error("Scene request failed", err.code ?? err.name);
    return res.status(500).json({ message: "The scene request failed. Try again." });
  };
  router.use("/properties/:id/scene", onError);
  return router;
}
