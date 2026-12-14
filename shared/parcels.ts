import { z } from "zod";
export const parcelService =
  "https://services.nconemap.gov/secure/rest/services/NC1Map_Parcels/MapServer/1";
export const parcelSchema = z.object({
  spatialReference: z.object({ wkid: z.literal(32119) }),
  features: z
    .array(
      z.object({
        attributes: z.object({
          parno: z.string(),
          altparno: z.string().regex(/^\d+$/),
          cntyname: z.literal("Gaston"),
          gisacres: z.number().positive().finite(),
          transfdate: z.number().int(),
          revisedate: z.number().int().nullable(),
        }),
        geometry: z.object({
          rings: z
            .array(
              z
                .array(z.tuple([z.number().finite(), z.number().finite()]))
                .min(4),
            )
            .min(1),
        }),
      }),
    )
    .min(1)
    .max(100),
});
export type ParcelSnapshot = z.infer<typeof parcelSchema>;
export function validateSnapshot(raw: unknown, refs: string) {
  const ids = refs.split(",").map((x) => x.trim());
  const parsed = parcelSchema.parse(raw);
  const found = new Set(parsed.features.map((f) => f.attributes.altparno));
  if (
    found.size !== parsed.features.length ||
    found.size !== ids.length ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !found.has(id))
  )
    throw new Error("Parcel ID mismatch");
  return parsed;
}
