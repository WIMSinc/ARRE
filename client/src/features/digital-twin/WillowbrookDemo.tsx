import { parseLots, compactLots } from "./phase";
import { ParcelReview } from "./ParcelReview";
import "./print.css";
import { reviewFile } from "./review-file";
import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import PortalLayout from "@/components/PortalLayout";
import { Button } from "@/components/ui/button";
import {
  lotCategories,
  type LotCategory,
  type ProjectFact,
  type TwinProject,
} from "@shared/digital-twin";
import TwinCanvas, { type View } from "./TwinCanvas";

export const willowbrookQuery = ["/api/demos/willowbrook"] as const;
const categories = Object.keys(lotCategories) as LotCategory[];

function Facts({ title, facts }: { title: string; facts: ProjectFact[] }) {
  return (
    <section className="rounded-lg border p-5">
      {!facts.length && <p>No matching project records.</p>}
      <h2 className="text-lg font-bold">{title}</h2>
      <dl className="mt-3 divide-y">
        {facts.map(({ label, value, source }) => (
          <div key={label} className="py-3">
            <dt className="font-semibold">{label}</dt>
            <dd className="mt-1 text-sm">
              {value}
              <span className="mt-1 block text-xs text-muted-foreground">
                {source}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function TwinExplorer({ project }: { project: TwinProject }) {
  const [view, setView] = useState<View>("overhead");
  const [reset, setReset] = useState(0);
  const [showPlan, setShowPlan] = useState(true);
  const [visibleCategories, setVisibility] = useState({
    rear: true,
    front: true,
    detached: true,
  });
  const [selected, setSelected] = useState<number | null>(null);
  const [focus, setFocus] = useState(0);
  const [input, setInput] = useState("");
  const [phase, setPhase] = useState(new Set<number>());
  const [notes, setNotes] = useState("");
  const [search, setSearch] = useState("");
  const ids = new Set(project.dataset.lots.map((l) => l.n));
  const parsed = parseLots(input, ids);
  const [comments, setComments] = useState<Record<number, string>>({});
  const [message, setMessage] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const schema = reviewFile(project.name, project.revision, ids);
  const entries = Object.entries(comments)
    .filter(([, body]) => body.trim())
    .map(([lot, body]) => ({ lot: Number(lot), body }));
  const pending = input !== compactLots(phase);
  function save() {
    const draft = schema.parse({
      format: "arre-review-v1",
      project: project.name,
      revision: project.revision,
      inventory: compactLots(ids),
      phase: compactLots(phase),
      notes,
      comments: entries,
    });
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(draft, null, 2)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "ARRE-" + project.name + "-review.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("Review file prepared. Keep it with authorized reviewers.");
  }
  async function load(source: File) {
    try {
      if (source.size > 1024 * 1024) throw Error();
      const draft = schema.parse(JSON.parse(await source.text()));
      if (
        (pending || notes || entries.length || phase.size) &&
        !window.confirm(
          "Replace your current phase and all notes with this review?",
        )
      )
        return;
      update(parseLots(draft.phase, ids)!);
      setNotes(draft.notes);
      setComments(
        Object.fromEntries(draft.comments.map((c) => [c.lot, c.body])),
      );
      setMessage("Review loaded. " + draft.comments.length + " lot comments.");
    } catch {
      setMessage(
        "Cannot load this file. Check the project, revision, lot inventory and file format.",
      );
    }
  }
  const facts = project.facts.map((f) =>
    project.parcels && f.label === "Parcel references"
      ? {
          ...f,
          source:
            "Handoff IDs matched to NC OneMap alternate IDs. Development extent and survey alignment remain unverified.",
        }
      : f,
  );
  const update = (ids: Set<number>) => {
    setPhase(ids);
    setInput(compactLots(ids));
  };
  const threshold = project.constraints.find(
    (c) => c.label === "Second entrance",
  );
  const limit = Number(threshold?.value.match(/No more than (\d+) lots/i)?.[1]);
  const lot = project.dataset.lots.find(({ n }) => n === selected);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">
          {project.name} digital twin
        </h1>
        <Button className="print:hidden" onClick={() => window.print()}>
          Print review
        </Button>
      </div>
      <p className="mt-1 text-muted-foreground">
        {project.location} · {project.revision} concept model
      </p>
      <p className="my-4 rounded-md border bg-muted/50 px-3 py-2 text-sm">
        Plan-label positions come from the September 2024 preliminary plat.
        Building massing, orientation and dimensions are inferred. The site is
        flat and has no survey georeferencing. Lot selection identifies a
        building mass and its record.
      </p>
      <div className="my-4 grid print:grid-cols-4 grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Model inventory", project.dataset.lots.length + " lots"],
          [
            "Preliminary site",
            project.facts.find((f) => f.label === "Site area")?.value,
          ],
          ["GIS matches", project.parcels?.features.length ?? "Unavailable"],
          ["Draft phase", phase.size + " lots"],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">{label}</p>
            <strong className="text-lg">{value}</strong>
          </div>
        ))}
      </div>
      <div className="grid items-start print:hidden gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <section aria-label="3D viewer" className="min-w-0 space-y-3">
          <div className="flex flex-wrap gap-2">
            {(["overhead", "perspective"] as const).map((item) => (
              <Button
                key={item}
                size="sm"
                variant={view === item ? "secondary" : "outline"}
                aria-pressed={view === item}
                onClick={() => setView(item)}
              >
                {item === "overhead" ? "Overhead" : "Perspective"}
              </Button>
            ))}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setReset((value) => value + 1)}
            >
              Reset view
            </Button>
          </div>
          <TwinCanvas
            phase={phase}
            focus={focus}
            project={project}
            view={view}
            reset={reset}
            showPlan={showPlan}
            visibleCategories={visibleCategories}
            selected={selected}
            onSelect={setSelected}
          />
          <p className="text-sm text-muted-foreground">
            Drag to orbit, right-drag or use two fingers to pan, and scroll or
            pinch to zoom. Click a visible mass to inspect its lot.
          </p>
        </section>
        <aside aria-label="Layers and lot information" className="space-y-4">
          <fieldset className="space-y-2 rounded-lg border px-4 pb-4 pt-2">
            <legend className="px-1 font-semibold">Visible layers</legend>
            <label className="flex gap-2 text-sm">
              <input
                type="checkbox"
                checked={showPlan}
                onChange={(event) => setShowPlan(event.target.checked)}
              />{" "}
              Engineering plan
            </label>
            {categories.map((category) => (
              <label key={category} className="flex gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={visibleCategories[category]}
                  onChange={(event) => {
                    const enabled = event.target.checked;
                    setVisibility((current) => ({
                      ...current,
                      [category]: enabled,
                    }));
                    if (!enabled && lot?.type === category) setSelected(null);
                  }}
                />
                {lotCategories[category]} (
                {
                  project.dataset.lots.filter((row) => row.type === category)
                    .length
                }
                )
              </label>
            ))}
          </fieldset>
          <section className="rounded-lg border p-4">
            <h2 className="mb-3 font-semibold">Lot details</h2>
            <label htmlFor="twin-lot" className="mb-1 block text-sm">
              Select lot
            </label>
            <select
              id="twin-lot"
              className="w-full rounded-md border bg-white p-2 text-sm"
              value={selected ?? ""}
              onChange={(event) =>
                setSelected(
                  event.target.value ? Number(event.target.value) : null,
                )
              }
            >
              <option value="">Choose a lot</option>
              {project.dataset.lots
                .filter((row) => visibleCategories[row.type])
                .map((row) => (
                  <option key={row.n} value={row.n}>
                    Lot {row.n} · {lotCategories[row.type]}
                  </option>
                ))}
            </select>
            {lot && (
              <div className="my-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setFocus(focus + 1)}
                >
                  Focus lot
                </Button>
                <Button
                  size="sm"
                  disabled={input !== compactLots(phase)}
                  onClick={() => {
                    const next = new Set(phase);
                    if (!next.delete(lot.n)) next.add(lot.n);
                    update(next);
                  }}
                >
                  {phase.has(lot.n) ? "Remove from phase" : "Add to phase"}
                </Button>
              </div>
            )}
            {lot && (
              <dl className="mt-3 space-y-2 text-sm" aria-live="polite">
                <div>
                  <dt className="font-semibold">Lot {lot.n}</dt>
                  <dd>{lotCategories[lot.type]}</dd>
                </div>
                <div>
                  <dt className="font-semibold">Local plan position</dt>
                  <dd>
                    X {lot.x} m · Y {lot.y} m
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold">Inferred mass dimensions</dt>
                  <dd>
                    {lot.w} m wide × {lot.d} m deep × {lot.h} m high
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold">Inferred orientation</dt>
                  <dd>
                    {((lot.a * 180) / Math.PI).toFixed(1)}° in the plan frame
                  </dd>
                </div>
              </dl>
            )}
            {lot && (
              <label className="mt-3 block text-sm font-semibold">
                Comment on lot {lot.n}
                <textarea
                  className="mt-2 block w-full rounded border p-2 font-normal"
                  maxLength={500}
                  value={comments[lot.n] ?? ""}
                  onChange={(e) =>
                    setComments({ ...comments, [lot.n]: e.target.value })
                  }
                />
              </label>
            )}
          </section>
        </aside>
      </div>
      <section className="my-6 rounded-xl border p-5">
        <div className="flex flex-wrap justify-between gap-4">
          <h2 className="text-lg font-bold">Phasing study</h2>
          <span className="text-sm font-medium">
            Hypothetical · No approved sequence
          </span>
        </div>
        <p className="my-2 text-sm text-muted-foreground print:hidden">
          Enter lot IDs or ranges. Draft lots appear in red and the selected lot
          in gold. Hidden categories still count. Include all lots to be platted
          before the second entrance.
        </p>
        <div className="flex flex-wrap gap-2 print:hidden">
          <input
            aria-label="Draft lot IDs"
            className="min-w-0 flex-1 rounded-md border p-2 text-sm"
            placeholder="1–50, 65, 72"
            maxLength={1800}
            value={input}
            onChange={(e) => setInput(e.target.value.replace(/[–—]/g, "-"))}
          />
          <Button disabled={!parsed} onClick={() => parsed && update(parsed)}>
            Apply lots
          </Button>
          <Button variant="outline" onClick={() => update(new Set())}>
            Clear
          </Button>
        </div>
        {!parsed && (
          <p className="text-sm text-primary print:hidden" role="alert">
            Use existing IDs and ascending ranges separated by commas.
          </p>
        )}
        {input !== compactLots(phase) && (
          <p className="text-sm print:hidden">
            Unapplied edits. Totals and print use the last applied selection.
          </p>
        )}
        <div className="my-4 rounded-lg bg-neutral-50 p-4" aria-live="polite">
          <strong>
            {phase.size} of {project.dataset.lots.length} lots included
          </strong>
          {limit > 0 && (
            <>
              <div className="my-2 h-2 rounded bg-neutral-200">
                <div
                  className="h-full rounded bg-primary"
                  style={{
                    width: Math.min(100, (phase.size / limit) * 100) + "%",
                  }}
                />
              </div>
              <p className="text-sm font-semibold">
                {phase.size > limit
                  ? phase.size -
                    limit +
                    " over the preliminary limit. Verify second entrance completion before proceeding."
                  : limit -
                    phase.size +
                    " remaining before the preliminary limit."}
              </p>
            </>
          )}
          <p className="mt-2 text-xs">
            {threshold?.value} {threshold?.source}
          </p>
          <p className="mt-2 text-sm">
            {categories
              .map(
                (k) =>
                  lotCategories[k] +
                  " · " +
                  project.dataset.lots.filter(
                    (l) => l.type === k && phase.has(l.n),
                  ).length,
              )
              .join("  /  ")}
          </p>
          {phase.size > 0 && (
            <p className="mt-2 text-sm">Draft IDs · {compactLots(phase)}</p>
          )}
          {lot && (
            <p className="hidden print:block">
              Selected lot {lot.n} · {lotCategories[lot.type]}
            </p>
          )}
        </div>
        <label className="text-sm font-semibold print:hidden">
          Review notes · Included in print and review files
          <textarea
            className="mt-2 block w-full rounded border p-3 font-normal"
            value={notes}
            maxLength={1600}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Record a decision or follow-up for this phase…"
          />
        </label>
        <p className="hidden whitespace-pre-wrap break-words print:block">
          {notes}
        </p>
      </section>
      <section className="my-5 rounded-xl border p-5">
        <h2 className="font-semibold">Lot comments · {entries.length}</h2>
        {entries.map(({ lot: id, body }) => (
          <div
            key={id}
            className="mt-2 flex items-start gap-3 border-t pt-2 text-sm"
          >
            <button
              className="shrink-0 font-semibold text-primary"
              onClick={() => {
                const item = project.dataset.lots.find((l) => l.n === id)!;
                setVisibility({ ...visibleCategories, [item.type]: true });
                setSelected(id);
                setFocus(focus + 1);
                document
                  .querySelector('[aria-label="3D viewer"]')
                  ?.scrollIntoView({ block: "center" });
              }}
            >
              Lot {id}
            </button>
            <p className="whitespace-pre-wrap break-words min-w-0">{body}</p>
          </div>
        ))}
        <div className="print:hidden">
          <p className="my-3 text-sm text-muted-foreground">
            Save before leaving. This local file contains the project name,
            revision, lot IDs, applied phase and comments. Keep notes private.
            No model, plan or parcel geometry is included.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={pending} onClick={save}>
              Save review file
            </Button>
            <Button variant="outline" onClick={() => file.current?.click()}>
              Open review file
            </Button>
            <input
              ref={file}
              hidden
              type="file"
              accept=".json"
              onChange={(e) => {
                const chosen = e.target.files?.[0];
                e.target.value = "";
                if (chosen) void load(chosen);
              }}
            />
          </div>
          <p className="mt-2 text-sm" role="status">
            {message}
          </p>
        </div>
      </section>
      {project.parcels && <ParcelReview data={project.parcels} />}
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        aria-label="Search project records"
        placeholder="Search project records, e.g. sewer or wetlands"
        className="w-full rounded-lg border p-3 text-sm print:hidden"
      />
      {search && (
        <div role="status" className="mt-3 print:hidden">
          <Facts
            title="Matching records"
            facts={[...facts, ...project.constraints].filter((f) =>
              Object.values(f)
                .join(" ")
                .toLowerCase()
                .includes(search.toLowerCase()),
            )}
          />
        </div>
      )}
      <div
        className={
          "mt-6 gap-5 lg:grid-cols-2 print:grid-cols-2 print:break-before-page " +
          (search ? "hidden print:grid" : "grid")
        }
      >
        <Facts
          title="Development metrics"
          facts={[
            {
              label: "Lots in the model",
              value: String(project.dataset.lots.length),
              source: project.dataset.source,
            },
            ...facts,
          ]}
        />
        <Facts title="Development constraints" facts={project.constraints} />
      </div>
    </>
  );
}

export default function WillowbrookDemo() {
  const project = useQuery<TwinProject>({ queryKey: willowbrookQuery });
  return (
    <PortalLayout>
      <main className="project-brief flex-1 overflow-auto px-4 py-6 sm:px-7">
        <div className="mx-auto max-w-[94rem]">
          <Link
            href="/viewer"
            className="print:hidden mb-3 inline-block text-sm text-primary hover:underline"
          >
            ← Viewer directory
          </Link>
          {project.isPending && <p role="status">Loading Willowbrook…</p>}
          {project.isError && (
            <p role="alert">Willowbrook is unavailable in this workspace.</p>
          )}
          {project.data && <TwinExplorer project={project.data} />}
        </div>
      </main>
    </PortalLayout>
  );
}
