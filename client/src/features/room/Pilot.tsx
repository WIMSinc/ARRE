import { useState } from "react";
import { sectors } from "../scenarios/sectors";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function Pilot() {
  const [sector, choose] = useState(sectors[0]);
  const [goal, update] = useState("");
  const booking = import.meta.env.VITE_DEMO_BOOKING_URL;
  const checkout = import.meta.env.VITE_STRIPE_TEST_LINK;
  const link = (url: string) =>
    url?.startsWith("https://") && URL.canParse(url);
  function prepare() {
    const contents = [
      "ARRE · Pilot review",
      sector.name,
      goal.trim(),
      "Proposed comparison: " + sector.metric,
      ...sector.review,
      "Bring approved site information only.",
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([contents], { type: "text/plain" }));
    a.download = "ARRE-" + sector.id + "-agenda.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <section className="mt-6 rounded-xl border p-6">
      <h2 className="text-2xl font-bold">Plan a pilot review</h2>
      <p className="my-3 text-sm text-muted-foreground">
        Select a sector and prepare a meeting agenda. Your answers stay on this
        device.
      </p>
      <label className="font-semibold">
        Industry
        <select
          className="my-2 block w-full rounded-lg border p-3"
          value={sector.id}
          onChange={(e) => {
            choose(sectors.find((s) => s.id === e.target.value)!);
            update("");
          }}
        >
          {sectors.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <Link
        className="text-sm font-semibold text-primary underline"
        href={"/scenarios?sector=" + sector.id}
      >
        {sector.title} →
      </Link>
      <label className="mt-5 block font-semibold">
        Which decision are you preparing for?
        <textarea
          maxLength={500}
          className="my-2 block w-full rounded-lg border p-3 font-normal"
          value={goal}
          onChange={(e) => update(e.target.value)}
        />
      </label>
      <ul className="my-4 list-disc pl-5 text-sm">
        {sector.review.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3">
        <Button disabled={!goal.trim()} onClick={prepare}>
          Download agenda
        </Button>
        {link(booking) && (
          <Button asChild variant="outline">
            <a href={booking} rel="noreferrer" target="_blank">
              Book a demo
            </a>
          </Button>
        )}
        {link(checkout) &&
          /^https:\/\/buy\.stripe\.com\/test_[a-zA-Z0-9]+$/.test(checkout) && (
            <Button asChild variant="outline">
              <a href={checkout} rel="noreferrer" target="_blank">
                Stripe test checkout
              </a>
            </Button>
          )}
      </div>
      {!link(booking) && (
        <p className="mt-4 text-xs text-muted-foreground">
          Booking is not connected. Downloading an agenda does not schedule a
          meeting.
        </p>
      )}
    </section>
  );
}
