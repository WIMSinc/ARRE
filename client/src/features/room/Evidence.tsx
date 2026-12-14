import { useState } from "react";
import { BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";

type LocalModel = {
  availability: () => Promise<string>;
  create: () => Promise<{
    prompt: (s: string) => Promise<string>;
    destroy: () => void;
  }>;
};
type RecordItem = { label: string; value: string; source: string };
export default function Evidence({ records }: { records: RecordItem[] }) {
  const [q, ask] = useState("");
  const [result, show] = useState<{ indices: number[]; status: string }>();
  const [busy, setBusy] = useState(false);
  const model = (window as Window & { LanguageModel?: LocalModel })
    .LanguageModel;
  async function answer() {
    const terms =
      q
        .toLowerCase()
        .match(/[a-z0-9]+/g)
        ?.filter(
          (w) =>
            w.length > 2 &&
            ![
              "the",
              "which",
              "what",
              "how",
              "are",
              "for",
              "can",
              "and",
              "this",
              "does",
              "from",
            ].includes(w),
        ) ?? [];
    const matches = records
      .map((r, i) => ({
        i,
        score: terms.filter((t) =>
          [r.label, r.value, r.source].join(" ").toLowerCase().includes(t),
        ).length,
      }))
      .filter((m) => m.score)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((m) => m.i);
    setBusy(true);
    try {
      if (model && (await model.availability()) === "available") {
        const session = await model.create();
        try {
          const raw = await session.prompt(
            "Select up to three relevant evidence rows for the question. Return only a JSON array of zero-based row numbers. Return [] if unsupported. Rows: " +
              JSON.stringify(records) +
              " Question: " +
              q,
          );
          const ids = JSON.parse(raw);
          if (
            Array.isArray(ids) &&
            ids.length > 0 &&
            ids.length <= 3 &&
            ids.every(
              (i) => Number.isInteger(i) && i >= 0 && i < records.length,
            )
          ) {
            show({
              indices: Array.from(new Set<number>(ids)),
              status: "On-device AI selection · original records",
            });
            return;
          }
        } finally {
          session.destroy();
        }
      }
    } catch {
      /* A missing or incompatible browser model falls back to literal search. */
    } finally {
      setBusy(false);
    }
    show({
      indices: matches,
      status: matches.length
        ? "Keyword matches · original records"
        : "No matching evidence. Try a term from the records.",
    });
  }
  return (
    <section className="my-5 rounded-xl border p-5 print:hidden">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <BookOpen className="text-primary" />
        Ask about this review
      </h2>
      <p className="my-2 text-sm text-muted-foreground">
        Find source passages using an available on-device browser model or
        keyword search. Questions stay on this device.
      </p>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void answer();
        }}
      >
        <input
          aria-label="Question"
          maxLength={300}
          value={q}
          onChange={(e) => {
            ask(e.target.value);
            show(undefined);
          }}
          disabled={busy}
          className="min-w-0 flex-1 rounded-lg border p-2 text-sm"
          placeholder={"Ask about " + records[0]?.label.toLowerCase() + "…"}
        />
        <Button disabled={busy || !q.trim()}>
          {busy ? "Checking…" : "Find evidence"}
        </Button>
      </form>
      <div className="mt-2 flex flex-wrap gap-2">
        {records.slice(0, 4).map((r) => (
          <button
            key={r.label}
            disabled={busy}
            className="rounded-full bg-neutral-100 px-3 py-2 text-xs font-semibold"
            onClick={() => {
              ask(r.label);
              show(undefined);
            }}
          >
            {r.label}
          </button>
        ))}
      </div>
      {result && (
        <div role="status">
          <p className="mt-4 text-sm font-semibold">{result.status}</p>
          {result.indices.map(
            (id) =>
              records[id] && (
                <div
                  key={id}
                  className="mt-3 border-l-2 border-primary pl-3 text-sm"
                >
                  <strong>{records[id].label}</strong>
                  <p>{records[id].value}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {records[id].source}
                  </p>
                </div>
              ),
          )}
        </div>
      )}
    </section>
  );
}
