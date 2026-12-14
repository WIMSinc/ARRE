import { sectors } from "../scenarios/sectors";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowDown,
  Box,
  RotateCcw,
  Printer,
  Layers,
  Move3d,
  ArrowUpRight,
} from "lucide-react";
import { Link } from "wouter";
import logo from "@/assets/arre-brand.png";
import Footer from "@/components/Footer";
import { area, buildings, format, plans, total } from "./district";
import type { createDistrict } from "./model";
import "./review.css";

export default function SiteReview() {
  const [selected, select] = useState(0);
  const [plan, setPlan] = useState(0);
  const [status, setStatus] = useState("Loading 3D model…");
  const picture = useRef<HTMLImageElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const pins = useRef<HTMLButtonElement[]>([]);
  const scene = useRef<ReturnType<typeof createDistrict>>();
  useEffect(() => {
    let active = true;
    const fallback = () =>
      setStatus("3D unavailable · Compare both plans below");
    const container = host.current!;
    const capture = () => {
      if (scene.current && picture.current)
        picture.current.src = scene.current.snapshot();
    };
    window.addEventListener("beforeprint", capture);
    container.addEventListener("webglcontextlost", fallback, true);
    import("./model")
      .then(({ createDistrict }) => {
        if (!active) return;
        scene.current = createDistrict(container, pins.current, select);
        setStatus("");
      })
      .catch(() => {
        if (active) fallback();
      });
    return () => {
      active = false;
      window.removeEventListener("beforeprint", capture);
      container.removeEventListener("webglcontextlost", fallback, true);
      scene.current?.dispose();
    };
  }, []);
  useEffect(() => {
    if (!status) scene.current?.update(plan, selected);
  }, [plan, selected, status]);
  const current = buildings[selected];
  return (
    <div className="review">
      <header className="border-b print:hidden">
        <div className="frame flex h-[76px] items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-3 text-xl font-bold tracking-tight"
          >
            <img src={logo} alt="" className="size-10" /> ARRE
          </Link>
          <nav
            className="hidden gap-5 text-sm font-semibold lg:flex"
            aria-label="Main navigation"
          >
            <Link href="/portfolio">Portfolio</Link>
            <a href="#compare">Plan comparison</a>
            <Link href="/scenarios">Scenario studio</Link>
            <Link href="/viewer">3D viewer</Link>
            <Link href="/contact">Plan a pilot</Link>
          </nav>
          <Link href="/portfolio" className="text-sm font-semibold lg:hidden">
            Portfolio
          </Link>
          <Link
            href="/operations"
            className="inline-flex items-center gap-3 rounded-lg bg-black px-3 sm:px-5 py-3 text-sm font-semibold text-white hover:bg-neutral-800"
          >
            Client portal <ArrowUpRight size={16} />
          </Link>
        </div>
      </header>
      <main>
        <section id="model" className="hero print:hidden">
          <div className="frame">
            <div className="pitch">
              <p className="eyebrow flex items-center gap-3">
                <span className="h-0.5 w-8 bg-primary" />
                Site intelligence
              </p>
              <h1>
                See the site.
                <br />
                Shape what
                <br />
                comes next<span className="text-primary">.</span>
              </h1>
              <p className="mb-8 mt-6 max-w-[26rem] text-lg leading-relaxed text-muted-foreground">
                Explore a site in 3D, compare development options and bring a
                clear proposal to your next project review.
              </p>
              <a
                className="inline-flex items-center gap-5 rounded-lg bg-primary px-6 py-4 font-semibold text-white hover:bg-red-800"
                href="#compare"
              >
                Compare plans <ArrowDown size={18} />
              </a>
            </div>
            <div
              className="stage"
              id="district"
              role="group"
              aria-label="Harbor Square fictional site model"
            >
              <div ref={host} className="model" />
              {status && (
                <p
                  role="status"
                  className="absolute inset-0 grid place-items-center bg-neutral-50 text-center"
                >
                  {status}
                </p>
              )}
              {buildings.map((b, i) => (
                <button
                  key={b.name}
                  ref={(el) => {
                    if (el) pins.current[i] = el;
                  }}
                  hidden={!!status}
                  className="pin"
                  aria-pressed={selected === i}
                  onClick={() => select(i)}
                >
                  {b.name}
                  {selected === i && <span> · {b.floors[plan]} floors</span>}
                </button>
              ))}
              {!status && (
                <div className="controls">
                  <span className="flex items-center gap-2 px-3 text-xs font-medium">
                    <Move3d size={16} /> Drag to orbit
                  </span>
                  <button
                    title="Overhead view"
                    aria-label="Overhead view"
                    onClick={() => scene.current?.view(true)}
                  >
                    <Layers size={18} />
                  </button>
                  <button
                    title="Reset view"
                    aria-label="Reset view"
                    onClick={() => scene.current?.view()}
                  >
                    <RotateCcw size={17} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
        <img
          ref={picture}
          alt="Selected Harbor Square design"
          className="hidden print:block mx-auto max-h-[185px]"
        />
        <section id="compare" className="border-y">
          <div className="frame flex flex-wrap items-center justify-between gap-5 py-7">
            <div className="flex items-center gap-4">
              <Box className="text-primary" size={32} />
              <div>
                <h2 className="text-2xl font-bold tracking-tight">
                  Harbor Square
                </h2>
                <p className="text-sm text-muted-foreground">
                  Mixed-use development · Fictional study
                </p>
              </div>
            </div>
            <div
              className="flex rounded-xl bg-neutral-100 p-1.5 print:hidden"
              role="group"
              aria-label="Development plan"
            >
              {plans.map((name, i) => (
                <button
                  key={name}
                  aria-pressed={plan === i}
                  className="rounded-lg px-4 py-3 text-sm font-semibold aria-pressed:bg-white aria-pressed:shadow-sm sm:px-6"
                  onClick={() => setPlan(i)}
                >
                  {name}
                </button>
              ))}
            </div>
            <div aria-live="polite">
              <p className="text-sm text-muted-foreground">Gross floor area</p>
              <strong className="text-2xl tracking-tight">
                {format(total(plan))} ft²
              </strong>
            </div>
            <button
              className="flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-semibold hover:bg-muted print:hidden"
              onClick={() => window.print()}
            >
              <Printer size={16} /> Print brief
            </button>
          </div>
        </section>
        <section className="frame py-14">
          <p className="eyebrow text-primary">Site review / {plans[plan]}</p>
          <h2 className="mb-4 mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            What changes with more housing?
          </h2>
          <p className="max-w-2xl leading-relaxed text-muted-foreground">
            Adding five residential floors and removing two office floors
            increases total floor area by {format(total(1) - total(0))} ft². The
            market and all three footprints stay the same.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {buildings.map((b, i) => (
              <button
                key={b.name}
                onClick={() => {
                  select(i);
                  if (!status)
                    document
                      .getElementById("district")
                      ?.scrollIntoView({ block: "center" });
                }}
                aria-pressed={selected === i}
                className="rounded-xl border p-5 text-left hover:bg-neutral-50 aria-pressed:border-primary"
              >
                <span className="mb-5 flex items-center justify-between text-xl font-bold">
                  {b.name}
                  <ArrowRight className="text-primary print:hidden" size={18} />
                </span>
                {plans.map((name, j) => (
                  <span
                    key={name}
                    className={
                      "flex flex-wrap justify-between gap-1 border-t py-3 text-sm " +
                      (j === plan ? "font-bold" : "text-muted-foreground")
                    }
                  >
                    <span>{name}</span>
                    <span>
                      {b.floors[j]} fl · {format(area(b, j))} ft²
                    </span>
                  </span>
                ))}
                <span className="block text-xs text-muted-foreground">
                  {b.width} × {b.depth} ft footprint
                </span>
              </button>
            ))}
          </div>
          <div
            className="my-6 border-l-2 border-primary bg-neutral-50 p-5"
            aria-live="polite"
          >
            <h3 className="font-bold">{current.name} · Review question</h3>
            <p className="mt-1">{current.question}</p>
          </div>
          <p className="text-sm text-muted-foreground">
            Illustrative figures use footprint × floor count. This concept has
            no surveyed boundaries, zoning analysis or verified capacity.
          </p>
          <p className="hidden print:block">
            ARRE · Harbor Square · {new Date().toLocaleDateString()}
          </p>
        </section>
        <section className="border-t bg-neutral-50 py-14 print:hidden">
          <div className="frame">
            <p className="eyebrow text-primary">Scenario studio</p>
            <h2 className="my-3 text-3xl font-bold tracking-tight">
              What are you planning?
            </h2>
            <p className="text-muted-foreground">
              Choose a sector to test assumptions and prepare a review brief.
            </p>
            <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {sectors.map((s) => (
                <Link
                  key={s.id}
                  href={"/scenarios?sector=" + s.id}
                  className="rounded-xl border bg-white p-5 hover:border-primary"
                >
                  <span className="flex items-center justify-between font-bold">
                    {s.name}
                    <ArrowRight size={16} className="text-primary" />
                  </span>
                  <span className="mt-2 block text-sm text-muted-foreground">
                    {s.title}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      <div className="print:hidden">
        <Footer />
      </div>
    </div>
  );
}
