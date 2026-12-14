// Node 24. Keep approved identifiers and returned geometry in the private fixture.
import { readFile, writeFile, rename } from "node:fs/promises";
import { parcelService, validateSnapshot } from "../shared/parcels.ts";
const root = ".arre-preview/willowbrook/";
const project = JSON.parse(await readFile(root + "project.json", "utf8"));
const refs = project.facts.find((f) => f.label === "Parcel references").value;
const ids = refs.split(",").map((x) => x.trim());
if (!ids.length || ids.length > 100 || ids.some((id) => !/^\d{1,12}$/.test(id)))
  throw Error("Invalid references");
const query = new URLSearchParams({
  where:
    "stcntyfips='37071' AND altparno IN (" +
    ids.map((x) => "'" + x + "'").join(",") +
    ")",
  outFields: "parno,altparno,cntyname,gisacres,transfdate,revisedate",
  returnGeometry: "true",
  outSR: "32119",
  f: "json",
});
const response = await fetch(parcelService + "/query?" + query, {
  signal: AbortSignal.timeout(30000),
});
if (!response.ok) throw Error("Parcel service returned " + response.status);
const data = validateSnapshot(await response.json(), refs);
await writeFile(root + "parcels.tmp", JSON.stringify(data));
await rename(root + "parcels.tmp", root + "parcels.json");
console.log("Updated", data.features.length, "parcel records");
