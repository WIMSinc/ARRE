import SiteContext from "../room/SiteContext";
import Evidence from "../room/Evidence";
import { lazy, Suspense } from "react";
const Room = lazy(() => import("../room/Room"));
import { useState } from "react";
import { Link } from "wouter";
import { Download, Printer, RotateCcw, ArrowRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { TwinProject } from "@shared/digital-twin";
import { willowbrookQuery } from "../digital-twin/WillowbrookDemo";
import PortalLayout from "@/components/PortalLayout";
import { Button } from "@/components/ui/button";
import { sectors } from "./sectors";
import "../digital-twin/print.css";

const fmt = (n: number) =>
  n.toLocaleString("en-US", { maximumFractionDigits: 2 });
function initial() {
  return sectors.map((s) => ({
    inputs: s.inputs.map((row) => [String(row[1]), String(row[2])]),
    notes: "",
    checks: s.review.map(() => false),
  }));
}
export default function Scenarios() {
  const { data: twin } = useQuery<TwinProject>({ queryKey: willowbrookQuery });
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      sectors.findIndex(
        (s) => s.id === new URLSearchParams(location.search).get("sector"),
      ),
    ),
  );
  const [drafts, setDrafts] = useState(initial);
  const study = sectors[index],
    draft = drafts[index];
  function edit(change: Partial<typeof draft>) {
    setDrafts((all) =>
      all.map((d, i) => (i === index ? { ...d, ...change } : d)),
    );
  }
  const valid = (v: string, i: number) => {
    const min = study.inputs[i][0].includes("%") ? 0 : study.inputs[i][4];
    return (
      v !== "" &&
      +v >= min &&
      +v <= study.inputs[i][3] &&
      (study.inputs[i][4] !== 1 || Number.isInteger(+v))
    );
  };
  const ready = draft.inputs.every((row, i) => row.every((v) => valid(v, i)));
  const results = [0, 1].map((j) =>
    study.calculate(draft.inputs.map((row) => +row[j])),
  );
  const delta = results[1] - results[0];
  const signed = (v: number) => (v > 0 ? "+" : "") + fmt(v);
  const records = ready
    ? [
        {
          label: study.metric,
          value:
            "Baseline " +
            fmt(results[0]) +
            " → Proposal " +
            fmt(results[1]) +
            " " +
            study.unit +
            " (" +
            signed(delta) +
            ")",
          source: study.formula,
        },
        ...study.inputs.map(([label], i) => ({
          label,
          value: draft.inputs[i].join(" → "),
          source: "Scenario assumptions · baseline and proposal",
        })),
        ...study.review.map((label, i) => ({
          label,
          value: draft.checks[i] ? "Reviewed" : "Open",
          source: "Review checklist",
        })),
      ]
    : [];
  const brief = ready
    ? [
        study.name + " · Illustrative review",
        ...records.map((r) => r.label + " · " + r.value + " · " + r.source),
        draft.notes,
      ].join("\n")
    : "";
  function download() {
    const rows = [
      ["ARRE illustrative study", study.name],
      ["Assumption", "Baseline", "Proposal"],
      ...study.inputs.map(([label], i) => [
        label,
        ...draft.inputs[i].map(Number),
      ]),
      [study.metric + " (" + study.unit + ")", ...results],
      ["Change", delta],
      ["Formula", study.formula],
      ...study.review.map((r, i) => [r, draft.checks[i] ? "Reviewed" : "Open"]),
    ];
    const csv = rows
      .map((row) =>
        row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
      )
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.download = "ARRE-" + study.id + ".csv";
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <PortalLayout>
      <main className="project-brief flex-1 overflow-auto p-5 lg:p-9">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.16em] text-primary">
                ARRE / {study.name}
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight">
                Scenario studio
              </h1>
            </div>
            <div className="flex flex-wrap gap-2 print:hidden">
              <Button disabled={!ready} variant="outline" onClick={download}>
                <Download />
                Export CSV
              </Button>
              <Button disabled={!ready} onClick={() => window.print()}>
                <Printer />
                Print brief
              </Button>
            </div>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            Illustrative assumptions · Save a version or print the brief before
            leaving.
          </p>
          <div
            className="my-6 flex flex-wrap gap-2 print:hidden"
            aria-label="Sector"
            role="group"
          >
            {sectors.map((s, i) => (
              <button
                key={s.id}
                onClick={() => {
                  setIndex(i);
                  history.replaceState(history.state, "", "?sector=" + s.id);
                }}
                aria-pressed={index === i}
                className="rounded-full border px-4 py-2 text-sm font-semibold hover:border-black aria-pressed:bg-black aria-pressed:text-white"
              >
                {s.name}
              </button>
            ))}
          </div>
          <h2 className="mb-4 mt-6 text-2xl font-bold tracking-tight">
            {study.title}
          </h2>
          <div className="grid items-start gap-5 xl:grid-cols-2">
            <section className="rounded-xl border p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-bold">Assumptions</h3>
                <Button
                  size="sm"
                  variant="ghost"
                  className="print:hidden"
                  onClick={() =>
                    edit({
                      inputs: initial()[index].inputs,
                      checks: [false, false],
                    })
                  }
                >
                  <RotateCcw />
                  Reset figures
                </Button>
              </div>
              {study.inputs.map(([label, , , max, step], i) => (
                <fieldset key={label} className="mb-4">
                  <legend className="mb-2 text-sm font-semibold">
                    {label}
                  </legend>
                  <div className="grid grid-cols-2 gap-4">
                    {["Baseline", "Proposal"].map((name, j) => (
                      <label
                        key={name}
                        className="text-xs text-muted-foreground"
                      >
                        {name}
                        <input
                          aria-label={label + " " + name}
                          type="number"
                          min={label.includes("%") ? 0 : step}
                          max={max}
                          step={step === 1 ? 1 : "any"}
                          value={draft.inputs[i][j]}
                          onChange={(e) =>
                            edit({
                              inputs: draft.inputs.map((row, k) =>
                                k === i
                                  ? row.map((v, l) =>
                                      l === j ? e.target.value : v,
                                    )
                                  : row,
                              ),
                              checks: [false, false],
                            })
                          }
                          aria-invalid={!valid(draft.inputs[i][j], i)}
                          className="mt-1 w-full rounded-lg border p-3 text-base font-semibold text-black aria-invalid:border-primary"
                        />
                      </label>
                    ))}
                  </div>
                  {draft.inputs[i].some((v) => !valid(v, i)) && (
                    <p role="alert" className="text-sm text-primary">
                      Enter {step === 1 ? "whole numbers" : "values"} from{" "}
                      {label.includes("%") ? 0 : step} to {fmt(max)}.
                    </p>
                  )}
                </fieldset>
              ))}
            </section>
            <section
              className="rounded-xl bg-neutral-950 p-6 text-white print:border print:bg-white print:text-black"
              aria-live="polite"
            >
              <h3 className="font-semibold">{study.metric}</h3>
              {ready ? (
                <>
                  <p className="my-4 text-4xl font-bold tracking-tight">
                    {signed(delta)}{" "}
                    <span className="text-base font-normal">{study.unit}</span>
                  </p>
                  {results.map((r, i) => (
                    <div key={i} className="my-4">
                      <div className="mb-2 flex justify-between gap-3 text-sm">
                        <span>{i ? "Proposal" : "Baseline"}</span>
                        <b>
                          {fmt(r)} {study.unit}
                        </b>
                      </div>
                      <div className="h-3 rounded-full bg-neutral-800 print:bg-neutral-100">
                        <div
                          style={{
                            width:
                              (100 * r) / (Math.max(...results) || 1) + "%",
                          }}
                          className={
                            "h-full rounded-full " +
                            (i ? "bg-primary" : "bg-neutral-400")
                          }
                        />
                      </div>
                    </div>
                  ))}
                  <div className="my-5 border-t border-neutral-700 pt-4 text-sm">
                    {results[0]
                      ? signed((100 * delta) / results[0]) + "% from baseline"
                      : "Zero baseline · percentage change undefined"}
                  </div>
                </>
              ) : (
                <p>Correct the assumptions to compare options.</p>
              )}
              <p className="text-sm text-neutral-300 print:text-black">
                {study.formula}
              </p>
            </section>
          </div>
          <section className="mt-5 rounded-xl border p-5">
            <h3 className="mb-3 font-bold">
              Review checklist · {draft.checks.filter(Boolean).length} of{" "}
              {study.review.length}
            </h3>
            {study.review.map((r, i) => (
              <label key={r} className="my-2 flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  className="mt-1 accent-primary"
                  checked={draft.checks[i]}
                  onChange={() =>
                    edit({
                      checks: draft.checks.map((v, j) => (i === j ? !v : v)),
                    })
                  }
                />
                {r}
              </label>
            ))}
            <textarea
              className="mt-3 w-full rounded-lg border p-3 text-sm print:hidden"
              aria-label="Decision notes"
              placeholder="Decision, owner and next step…"
              maxLength={1500}
              value={draft.notes}
              onChange={(e) => edit({ notes: e.target.value })}
            />
            <p className="hidden whitespace-pre-wrap break-words print:block">
              {draft.notes}
            </p>
          </section>
          {ready && (
            <Evidence key={JSON.stringify(records)} records={records} />
          )}
          <Suspense fallback={<p>Loading versions…</p>}>
            <Room brief={brief} />
          </Suspense>
          <div className="mt-5 print:hidden">
            <SiteContext />
          </div>
          <div className="mt-5 flex flex-wrap gap-6 text-sm font-semibold text-primary print:hidden">
            {twin && (
              <Link
                href="/demos/willowbrook"
                className="flex items-center gap-2"
              >
                Review Willowbrook <ArrowRight size={16} />
              </Link>
            )}
            <Link href="/">Harbor Square 3D study →</Link>
            <Link href="/data-integrations">Explore data sources →</Link>
          </div>
        </div>
      </main>
    </PortalLayout>
  );
}
