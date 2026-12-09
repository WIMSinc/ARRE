import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import PortalLayout from "@/components/PortalLayout";
import { Button } from "@/components/ui/button";
import { lotCategories, type LotCategory, type ProjectFact, type TwinProject } from "@shared/digital-twin";
import TwinCanvas, { type View } from "./TwinCanvas";

export const willowbrookQuery = ["/api/demos/willowbrook"] as const;
const categories = Object.keys(lotCategories) as LotCategory[];

function Facts({ title, facts }: { title: string; facts: ProjectFact[] }) {
  return <section className="rounded-lg border p-5">
    <h2 className="text-lg font-bold">{title}</h2>
    <dl className="mt-3 divide-y">
      {facts.map(({ label, value, source }) => <div key={label} className="py-3">
        <dt className="font-semibold">{label}</dt>
        <dd className="mt-1 text-sm">{value}<span className="mt-1 block text-xs text-muted-foreground">{source}</span></dd>
      </div>)}
    </dl>
  </section>;
}

function TwinExplorer({ project }: { project: TwinProject }) {
  const [view, setView] = useState<View>("overhead");
  const [reset, setReset] = useState(0);
  const [showPlan, setShowPlan] = useState(true);
  const [visibleCategories, setVisibility] = useState({ rear: true, front: true, detached: true });
  const [selected, setSelected] = useState<number | null>(null);
  const lot = project.dataset.lots.find(({ n }) => n === selected);

  return <>
    <h1 className="text-3xl font-bold tracking-tight">{project.name} digital twin</h1>
    <p className="mt-1 text-muted-foreground">{project.location} · {project.revision} concept model</p>
    <p className="my-4 rounded-md border bg-muted/50 px-3 py-2 text-sm">
      Plan-label positions come from the September 2024 preliminary plat. Building massing, orientation and dimensions are inferred. The site is flat and has no survey georeferencing. Lot selection identifies a building mass and its record.
    </p>
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]">
      <section aria-label="3D viewer" className="min-w-0 space-y-3">
        <div className="flex flex-wrap gap-2">
          {(["overhead", "perspective"] as const).map((item) => (
            <Button key={item} size="sm" variant={view === item ? "secondary" : "outline"} aria-pressed={view === item}
              onClick={() => setView(item)}>{item === "overhead" ? "Overhead" : "Perspective"}</Button>
          ))}
          <Button size="sm" variant="ghost" onClick={() => setReset((value) => value + 1)}>Reset view</Button>
        </div>
        <TwinCanvas project={project} view={view} reset={reset} showPlan={showPlan} visibleCategories={visibleCategories}
          selected={selected} onSelect={setSelected} />
        <p className="text-sm text-muted-foreground">Drag to orbit, right-drag or use two fingers to pan, and scroll or pinch to zoom. Click a visible mass to inspect its lot.</p>
      </section>
      <aside aria-label="Layers and lot information" className="space-y-4">
        <fieldset className="space-y-2 rounded-lg border px-4 pb-4 pt-2">
          <legend className="px-1 font-semibold">Visible layers</legend>
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={showPlan} onChange={(event) => setShowPlan(event.target.checked)} /> Engineering plan</label>
          {categories.map((category) => (
            <label key={category} className="flex gap-2 text-sm">
              <input type="checkbox" checked={visibleCategories[category]} onChange={(event) => {
                const enabled = event.target.checked;
                setVisibility((current) => ({ ...current, [category]: enabled }));
                if (!enabled && lot?.type === category) setSelected(null);
              }} />
              {lotCategories[category]} ({project.dataset.lots.filter((row) => row.type === category).length})
            </label>
          ))}
        </fieldset>
        <section className="rounded-lg border p-4">
          <h2 className="mb-3 font-semibold">Lot details</h2>
          <label htmlFor="twin-lot" className="mb-1 block text-sm">Select lot</label>
          <select id="twin-lot" className="w-full rounded-md border bg-white p-2 text-sm" value={selected ?? ""}
            onChange={(event) => setSelected(event.target.value ? Number(event.target.value) : null)}>
            <option value="">Choose a lot</option>
            {project.dataset.lots.filter((row) => visibleCategories[row.type]).map((row) => (
              <option key={row.n} value={row.n}>Lot {row.n} · {lotCategories[row.type]}</option>
            ))}
          </select>
          {lot && <dl className="mt-3 space-y-2 text-sm" aria-live="polite">
            <div><dt className="font-semibold">Lot {lot.n}</dt><dd>{lotCategories[lot.type]}</dd></div>
            <div><dt className="font-semibold">Local plan position</dt><dd>X {lot.x} m · Y {lot.y} m</dd></div>
            <div><dt className="font-semibold">Inferred mass dimensions</dt><dd>{lot.w} m wide × {lot.d} m deep × {lot.h} m high</dd></div>
            <div><dt className="font-semibold">Inferred orientation</dt><dd>{(lot.a * 180 / Math.PI).toFixed(1)}° in the plan frame</dd></div>
          </dl>}
        </section>
      </aside>
    </div>
    <div className="mt-6 grid gap-5 lg:grid-cols-2">
      <Facts title="Development metrics" facts={[{ label: "Lots in the model", value: String(project.dataset.lots.length), source: project.dataset.source }, ...project.facts]} />
      <Facts title="Development constraints" facts={project.constraints} />
    </div>
  </>;
}

export default function WillowbrookDemo() {
  const project = useQuery<TwinProject>({ queryKey: willowbrookQuery });
  return <PortalLayout>
    <main className="flex-1 overflow-auto px-4 py-6 sm:px-7">
      <div className="mx-auto max-w-[94rem]">
        <Link href="/viewer" className="mb-3 inline-block text-sm text-primary hover:underline">← Viewer directory</Link>
        {project.isPending && <p role="status">Loading Willowbrook…</p>}
        {project.isError && <p role="alert">Willowbrook is unavailable in this workspace.</p>}
        {project.data && <TwinExplorer project={project.data} />}
      </div>
    </main>
  </PortalLayout>;
}
