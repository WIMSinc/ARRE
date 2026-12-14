import { ExternalLink } from "lucide-react";
import { Link } from "wouter";
import PortalLayout from "@/components/PortalLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Source = {
  name: string;
  use: string;
  access: string;
  docs?: string;
  internal?: string;
};

const groups: { id: string; label: string; description: string; sources: Source[] }[] = [
  {
    id: "current", label: "Current",
    description: "Demo tools and manually refreshed snapshots. No continuous property or market feeds.",
    sources: [
      { name: "NC OneMap parcels", use: "Match Gaston County alternate IDs and inspect saved GIS polygons independently of the model.", access: "Private Willowbrook development fixture only · manual refresh",docs:"https://services.nconemap.gov/secure/rest/services/NC1Map_Parcels/MapServer/1" },
      { name: "GLB model upload", use: "Upload a self-contained GLB up to 25 MB and publish a versioned scene.", access: "Scene Studio · workspace demo", internal: "/viewer" },
      { name: "Model request", use: "Save a property brief for plans, BIM, scans or site maps for an assisted workflow.", access: "Brief intake · file conversion pending", internal: "/viewer" },
    ],
  },
  {
    id: "potential", label: "Potential",
    description: "Sources to evaluate for a U.S. pilot. Charlotte and Mecklenburg County are a proposed starting point.",
    sources: [
      { name: "Mecklenburg County Open Mapping", use: "Match a property to a county parcel ID and boundary.", access: "County download or published GIS service", docs: "https://maps.mecklenburgcountync.gov/openmapping/data.html" },
      { name: "Charlotte zoning", use: "Check applicable districts or overlays against adopted records.", access: "ArcGIS FeatureServer candidate · layer authority pending", docs: "https://services.arcgis.com/9Nl857LBlQVyzq54/arcgis/rest/services/Unified_Development_Ordinance_Zoning_Translation/FeatureServer" },
      { name: "Charlotte permit records", use: "Reference development and permit cases with official record links.", access: "Official lookup · use an authorized feed if available", docs: "https://www.charlottenc.gov/Growth-and-Development/Getting-Started-on-Your-Project/Search-Projects-and-Permits" },
      { name: "FEMA flood mapping", use: "Screen sites for mapped flood zones and show coverage and effective date.", access: "National Flood Hazard Layer", docs: "https://catalog.data.gov/dataset/national-flood-hazard-layer" },
      { name: "USGS terrain and lidar", use: "Add a surface context for site review and terrain alignment.", access: "3DEP via The National Map", docs: "https://www.usgs.gov/tools/national-map-viewer" },
      { name: "Census demographics and workforce", use: "Add household, population or workforce context at the proper geography.", access: "ACS API and LEHD downloads", docs: "https://www.census.gov/programs-surveys/acs/data/data-via-api.html" },
      { name: "NCDOT traffic counts", use: "Screen road volumes around a proposed development site.", access: "Published maps and count data", docs: "https://connect.ncdot.gov/resources/State-Mapping/Pages/Traffic-Volume-Maps.aspx" },
      { name: "NWS weather", use: "Show timestamped forecasts and alerts for a site when useful.", access: "NWS API · observations, forecasts and alerts", docs: "https://www.weather.gov/documentation/services-web-api" },
    ],
  },
  {
    id: "roadmap", label: "Roadmap",
    description: "Expand when a pilot shows a need and source coverage, rights and costs are established.",
    sources: [
      { name: "Expanded parcel coverage", use: "Cross-check regional records and fill multi-market coverage gaps.", access: "NC OneMap and licensed Regrid or another parcel provider", docs: "https://www.nconemap.gov/pages/parcels/" },
      { name: "3D site context and capture", use: "Align streamed surroundings with site models and ingest authorized surveys or BIM exports.", access: "Cesium / 3D Tiles and assisted IFC or survey intake", docs: "https://cesium.com/" },
      { name: "Property and mobility intelligence", use: "Add customer-approved comps or measured trade areas when needed for diligence.", access: "Contracted CRE and mobility data · start with customer files", docs: "https://www.placer.ai/products/api" },
      { name: "Insurance portfolio screening", use: "Use an approved location schedule and one agreed hazard source for inspection triage.", access: "Design partner and authorized data required" },
      { name: "Mining and drilling site review", use: "Review surface change or a permitted footprint against an operator survey and regulator records.", access: "One site and regulator per pilot", docs: "https://www.deq.nc.gov/about/divisions/energy-mineral-and-land-resources/mining-program" },
      { name: "Infrastructure corridors", use: "Compare proposed rights of way with official transport networks, crossings and easements.", access: "Federal transport data and approved local engineering records", docs:"https://geodata.bts.gov/" },
    ],
  },
];

export default function DataIntegrations() {
  return (
    <PortalLayout>
      <main className="flex-1 overflow-auto px-4 py-6 sm:px-7 sm:py-8">
        <div className="mx-auto max-w-5xl">
          <h1 className="text-3xl font-bold tracking-tight">Data Integrations</h1>
          <p className="mt-2 text-muted-foreground">Track data intake and candidate sources for property, planning and site reviews.</p>
          <Tabs defaultValue="current" className="mt-6">
            <TabsList aria-label="Integration stage">
              {groups.map(({ id, label }) => <TabsTrigger key={id} value={id}>{label}</TabsTrigger>)}
            </TabsList>
            {groups.map(({ id, description, sources }) => (
              <TabsContent key={id} value={id} className="mt-4">
                <p className="mb-4 text-sm text-muted-foreground">{description}</p>
                <ul className="divide-y rounded-lg border">
                  {sources.map((source) => (
                    <li key={source.name} className="flex flex-wrap items-start justify-between gap-3 p-4">
                      <div className="max-w-2xl">
                        <h2 className="font-semibold">{source.name}</h2>
                        <p className="mt-1 text-sm">{source.use}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{source.access}</p>
                      </div>
                      {source.docs && <a href={source.docs} target="_blank" rel="noreferrer" aria-label={`Source for ${source.name}`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">Source <ExternalLink aria-hidden="true" className="size-3.5" /></a>}
                      {source.internal && <Link href={source.internal} className="text-sm font-semibold text-primary hover:underline">Open Scene Studio</Link>}
                    </li>
                  ))}
                </ul>
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </main>
    </PortalLayout>
  );
}
