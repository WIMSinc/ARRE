import { useEffect, useState } from "react";
import { Crosshair, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";

type Point = { lat: number; lon: number };
function Sample({ point }: { point: Point }) {
  const { lat, lon } = point;
  const [width, zoom] = useState(4000);
  const [photo, setPhoto] = useState(false);
  const [error, fail] = useState(false);
  const [reading, setReading] = useState("Checking USGS…");
  const x = (6378137 * lon * Math.PI) / 180,
    y = 6378137 * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  const r = width / 2 / Math.cos((lat * Math.PI) / 180);
  const service = photo ? "USGSImageryOnly" : "USGSTopo";
  const map =
    "https://basemap.nationalmap.gov/arcgis/rest/services/" +
    service +
    "/MapServer/export?bbox=" +
    [x - r, y - r * 0.725, x + r, y + r * 0.725].join(",") +
    "&bboxSR=3857&imageSR=3857&size=800,580&format=jpg&f=image";
  const query =
    "https://epqs.nationalmap.gov/v1/json?x=" +
    lon +
    "&y=" +
    lat +
    "&units=Meters&wkid=4326&includeDate=true";
  useEffect(() => {
    fail(false);
  }, [map]);
  useEffect(() => {
    let active = true;
    fetch(query, {
      signal: AbortSignal.timeout(15000),
      referrerPolicy: "no-referrer",
    })
      .then(async (res) => {
        if (!res.ok) throw Error();
        const data = await res.json();
        const n = Number(data.value);
        if (
          !String(data.value ?? "").trim() ||
          !Number.isFinite(n) ||
          n < -500 ||
          n > 6500
        )
          throw Error();
        if (active)
          setReading(
            n.toFixed(1) +
              " m · Acquired " +
              (data.attributes?.AcquisitionDate || "date unknown"),
          );
      })
      .catch(() => {
        if (active) setReading("Elevation unavailable for this point");
      });
    return () => {
      active = false;
    };
  }, [query]);
  return (
    <div className="mt-5">
      <div className="mb-3 flex flex-wrap gap-2">
        {["Topographic", "Aerial"].map((name, i) => (
          <Button
            key={name}
            size="sm"
            aria-pressed={photo === !!i}
            variant={photo === !!i ? "secondary" : "outline"}
            onClick={() => setPhoto(!!i)}
          >
            {name}
          </Button>
        ))}
        <select
          className="rounded-md border px-2 text-sm"
          aria-label="Approximate map width"
          value={width}
          onChange={(e) => zoom(Number(e.target.value))}
        >
          {[1000, 4000, 16000].map((w) => (
            <option key={w} value={w}>
              {w / 1000} km across
            </option>
          ))}
        </select>
      </div>
      <div className="relative grid aspect-[800/580] max-w-[800px] place-items-center overflow-hidden rounded-xl border bg-neutral-100">
        {error ? (
          <a className="underline" href={map} target="_blank" rel="noreferrer">
            Retry directly at USGS
          </a>
        ) : (
          <>
            <img
              key={map}
              className="w-full"
              referrerPolicy="no-referrer"
              alt={service + " centered at " + lat + ", " + lon}
              src={map}
              onError={() => fail(true)}
            />
            <Crosshair className="absolute size-8 text-primary drop-shadow-[0_0_2px_white]" />
          </>
        )}
      </div>
      <p className="mt-3 text-sm font-bold" role="status">
        {lat}, {lon} · {reading}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        USGS The National Map ·{" "}
        <a className="underline" href={query} target="_blank" rel="noreferrer">
          Elevation source
        </a>{" "}
        · Approximate ground surface at the center point. Verify datum and
        survey control before design.
      </p>
    </div>
  );
}

export default function SiteContext() {
  const [point, choose] = useState<Point>();
  return (
    <section className="rounded-xl border p-5">
      <h2 className="flex gap-2 text-xl font-bold">
        <MapPin className="text-primary" />
        Site context
      </h2>
      <p className="my-3 text-sm text-muted-foreground">
        Enter a US point in decimal degrees. Loading sends coordinates to USGS.
        The Gastonia example is independent of Willowbrook.
      </p>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          choose({ lat: Number(d.get("lat")), lon: Number(d.get("lon")) });
        }}
      >
        {["Latitude", "Longitude"].map((s, i) => (
          <label key={s} className="text-sm font-semibold">
            {s}
            <input
              name={i ? "lon" : "lat"}
              className="mt-1 block w-32 rounded-md border p-2"
              required
              step="any"
              min={i ? -180 : -80}
              max={i ? 180 : 80}
              type="number"
              defaultValue={i ? -81.18 : 35.26}
            />
          </label>
        ))}
        <Button>Load USGS map</Button>
      </form>
      {point && <Sample key={point.lat + "," + point.lon} point={point} />}
    </section>
  );
}
