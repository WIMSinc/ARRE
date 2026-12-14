# Willowbrook digital twin

## Running the private preview

Use the existing ARRE demo environment and its owner-only Cloud preview. Open `/viewer` and choose Willowbrook, or open `/demos/willowbrook`. The Viewer directory shows the demo when the API verifies that the approved derivatives have been staged.

The working environment contains a local fixture at `.arre-preview/willowbrook/`. When staging an authorized copy in another private workspace, supply the starter GLB as `model.glb`, lot dataset as `lots.json`, and plan JPEG as `plan.jpg`. Supply `project.json` with name, location, revision and two arrays called facts and constraints. Each entry has a label, value and dated source. The approved preview metadata lives with the fixture. Keep the original handoff, PDFs, scan images and standalone reference HTML outside the checkout and serving directories. Vite denies direct access to `.arre-preview`. The API serves only the validated manifest, GLB, and JPEG and requires development demo mode. This uses the Cloud preview's access boundary and does not establish customer authentication.

## Data and rendering

ARRE already uses React, Wouter, Tailwind, Express, Drizzle/PostgreSQL and Three.js. The Willowbrook feature uses the portal layout, TanStack Query, Three.js GLTFLoader and OrbitControls. Existing Scene Studio and publication routes stay separate. The generic lot schema, project interface and canvas can support a follow-on model with the same conventions. The Willowbrook adapter owns the expected inventory and staging paths.

The starter contains 291 inferred masses and one textured flat base. The category inventory is 233 rear-load attached, 34 front-load attached and 24 detached. The 291 distinct IDs and categories match named GLB nodes. Lot JSON local plan X and Y map to GLB X and Z respectively. The largest center difference observed in the supplied mesh bounds was less than 0.0005 m, which checks consistency between assets. It does not measure agreement with geographic or survey control. The JPEG and the embedded PNG share 2001 × 1725 dimensions and the same plan alignment. The viewer applies the supplied JPEG to the existing UVs.

The viewer supports orbit, pan, zoom, overhead and perspective framing, layer toggles, and inspection through either rendered mass selection or a keyboard-accessible list. The plan layer is an engineering image, and the lot layer represents masses at source-derived label positions. Dimensions and orientation are inferred. The local model has no independently digitized lot, road, wetland, utility, parcel or environmental geometry. The separate optional GIS diagram is described below. Source dates and qualifications accompany the metrics and constraints. Current entitlement, traffic, delineation and service status need independent confirmation.

## Geospatial roadmap

- Keep Three.js for local editing and inspection. Evaluate CesiumJS as a separate geospatial view for streamed terrain, imagery and 3D Tiles once authorized data is available. Use one site to compare control-point error, elevation datum alignment, memory, loading performance, imagery rights and attribution. A full viewer migration is unnecessary for the local prototype.
- Consider MapLibre with vector tiles for the early 2D parcel and regulatory view if municipal vector overlays are needed before 3D terrain. Keep the GIS API independent of the viewer.
- Add a georeferencing record with source and target CRS, planar and vertical datums, surveyed controls, transform version, residuals and approval status. Test Gaston County and NC OneMap parcel sources, approved aerial imagery and USGS 3DEP. Preserve source baselines and distinguish surveyed, inferred and proposed geometry.
- Use versioned layer manifests and access-scoped snapshots for parcels, terrain, imagery, infrastructure, environmental constraints, zoning, permits and transport. Record coverage, dates, rights and confidence. Keep GIS snapshots distinct from authored model revisions, then add explicit scenario and phasing records with compared deltas.
- Preserve private originals and track CAD/BIM conversion and model revision separately. Future data APIs and AI summaries should link back to entitled, versioned records. XR clients can consume the portable scene and layer contracts after control-point alignment and device testing.

## Review workflow

Select a lot and choose Focus lot. Add individual lots or apply a comma-separated list of ranges as a hypothetical cumulative phase. The count includes hidden layers, with no duplicates. The preliminary plat entrance note supplies the threshold. A count within that threshold grants no entitlement. Confirm any previously platted lots and entrance completion separately. Selected masses are gold and other draft masses are red.

Save a review file before leaving. It contains the project name, revision, lot inventory IDs, applied selection, notes and comments in plain text. Share only with authorized collaborators who have the same private project staged. Import checks the project name, revision and inventory, with confirmation before replacing edits. These checks do not authenticate the author or prove that the underlying models are identical. Print includes the draft and all source summaries even during search. Keep printed briefs private.

## Optional NC OneMap snapshot

With an authorized Willowbrook fixture staged locally, run `node --use-env-proxy --use-system-ca scripts/refresh-parcels.mjs` on Node 24. The manual query sends the numeric reference IDs from the project metadata to the NC OneMap parcel service, scoped to Gaston County and its alternate parcel field. It requests polygons in EPSG 32119, identifiers, county, GIS acreage and date attributes. No owner or mailing fields are requested. The script validates a one-to-one ID match and replaces the ignored local snapshot only after validation. Reload the app to see the update. Removing the snapshot leaves the base demo usable.

Source attribution goes to NCCGIA, NC county governments and US EPA. The displayed dates describe record revision and transformation. Confirm currency, local records, redistribution rights and survey control before downstream use. Summed parcel areas can differ from the portion in a development. The parcel diagram uses projected coordinates independently of the local plan. Never infer survey alignment from the lot labels.
