import { useState } from "react";
import { parcelService, type ParcelSnapshot } from "@shared/parcels";

export function ParcelReview({ data }: { data: ParcelSnapshot }) {
  const [index, setIndex] = useState(0);
  const items = data.features;
  const points = items.flatMap((f) => f.geometry.rings.flat());
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  const left = Math.min(...xs),
    top = Math.max(...ys);
  const current = items[index].attributes;
  const date = (value: number) => new Date(value).toISOString().slice(0, 10);
  return (
    <section className="my-6 rounded-xl border p-5 break-inside-avoid">
      <div className="flex flex-wrap justify-between gap-3">
        <h2 className="text-lg font-bold">Parcel review</h2>
        <a
          href={parcelService}
          target="_blank"
          rel="noreferrer"
          className="text-sm text-primary underline"
        >
          NC OneMap · Parcel polygons ↗
        </a>
      </div>
      <div className="mt-4 grid gap-5 lg:grid-cols-2 print:grid-cols-2">
        <div className="relative rounded-lg border bg-neutral-50 p-3">
          <span className="absolute left-3 top-2 text-xs font-semibold">
            ↑ Grid north
          </span>
          <svg
            role="img"
            aria-label="Gaston County parcel outlines, selected parcel in red"
            className="h-72 w-full print:h-48"
            viewBox={[
              -15,
              -15,
              Math.max(...xs) - left + 30,
              top - Math.min(...ys) + 30,
            ].join(" ")}
          >
            {items.map(({ geometry, attributes }, i) => (
              <path
                key={i}
                onClick={() => setIndex(i)}
                className="cursor-pointer hover:opacity-80"
                fillRule="evenodd"
                fill={index === i ? "#D1232A" : "#d7d7d7"}
                stroke={index === i ? "#991c22" : "#565758"}
                strokeWidth="1.8"
                d={geometry.rings
                  .map(
                    (r) =>
                      "M" +
                      r
                        .map(([x, y]) => [x - left, top - y].join(","))
                        .join(" L") +
                      " Z",
                  )
                  .join(" ")}
              >
                <title>{attributes.altparno}</title>
              </path>
            ))}
          </svg>
          <p className="text-xs text-muted-foreground">
            NC State Plane · NAD83 · EPSG 32119 · meters
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold">
            {items.length} alternate IDs matched ·{" "}
            {items.reduce((s, f) => s + f.attributes.gisacres, 0).toFixed(2)}{" "}
            GIS acres
          </p>
          <div className="my-3 grid grid-cols-2 gap-2">
            {items.map(({ attributes: a }, i) => (
              <button
                key={a.altparno}
                onClick={() => setIndex(i)}
                aria-pressed={index === i}
                className="rounded-lg border p-3 text-left text-sm aria-pressed:border-primary aria-pressed:bg-red-50"
              >
                <b>{a.altparno}</b> · {a.gisacres} ac
              </button>
            ))}
          </div>
          <p aria-live="polite" className="text-sm">
            Parcel {current.parno} · Revised{" "}
            {current.revisedate ? date(current.revisedate) : "date unavailable"}{" "}
            · Transformed {date(current.transfdate)}
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            Compare the combined GIS area with the preliminary plat below.
            Verify which portions belong to the development before calculating
            density. No surveyed alignment to the 3D model.
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Saved snapshot · NCCGIA, NC county governments and US EPA
          </p>
        </div>
      </div>
    </section>
  );
}
