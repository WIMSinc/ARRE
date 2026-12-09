import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Box, Building2, FolderKanban, Glasses, Layers3, MapPin } from "lucide-react";
import { Link } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import architecture from "@/assets/arre-architecture.jpg";
import type { Project, Property, Stats } from "@shared/schema";

export default function Portal() {
  const properties = useQuery<Property[]>({ queryKey: ["/api/properties"] });
  const projects = useQuery<Project[]>({ queryKey: ["/api/projects"] });
  const stats = useQuery<Stats>({ queryKey: ["/api/stats"] });
  const portfolio = properties.data ?? [];
  const developments = projects.data ?? [];

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <Header />
      <main>
        <section className="relative isolate flex min-h-[28rem] items-center overflow-hidden bg-neutral-950 py-16 text-white sm:min-h-[37rem]">
          <img src={architecture} alt="" className="absolute inset-0 -z-20 size-full object-cover" fetchPriority="high" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/85 via-black/60 to-black/15" />
          <div className="mx-auto w-full max-w-[85rem] px-5 sm:px-8">
            <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
              Close faster with<br /><span className="text-red-400">mixed reality</span>
            </h1>
            <p className="mb-7 mt-5 max-w-md text-base leading-relaxed text-white/90 sm:text-lg">
              Turn commercial real estate models into immersive property tours. Prepare scenes, place hotspots, and publish views prospects can explore on the web.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg"><Link href="/viewer"><Glasses aria-hidden="true" /> Open 3D viewer</Link></Button>
              <Button asChild size="lg" variant="outline" className="border-white/50 bg-black/20 text-white hover:bg-white hover:text-black">
                <Link href="/operations">Open client portal <ArrowRight aria-hidden="true" /></Link>
              </Button>
            </div>
          </div>
        </section>
        <div className="mx-auto max-w-[85rem] space-y-10 px-5 pb-12 pt-7 sm:px-8">
          <section aria-label="Portfolio summary" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Total projects", value: projects.data?.length, Icon: FolderKanban },
              { label: "Active projects", value: stats.data?.activeProjects, Icon: Layers3 },
              { label: "Active properties", value: stats.data?.activeProperties, Icon: Building2 },
              { label: "Model records", value: stats.data?.models3d, Icon: Box },
            ].map(({ label, value, Icon }) => (
              <div key={label} className="flex items-start justify-between gap-2 rounded-lg border bg-white p-3.5 shadow-sm sm:p-5">
                <div><p className="text-xs text-muted-foreground sm:text-sm">{label}</p><p className="mt-1 text-2xl font-bold">{value ?? "—"}</p></div>
                <Icon aria-hidden="true" className="size-7 shrink-0 rounded-sm bg-accent p-1.5 text-primary sm:size-9 sm:p-2" />
              </div>
            ))}
          </section>
          {portfolio[0] && (
            <section className="grid gap-5 lg:grid-cols-[2fr_1fr]">
              <Card className="overflow-hidden shadow-sm">
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
                  <div>
                    <h2 className="text-lg font-bold">Featured property</h2>
                    <p className="mt-1 text-sm text-muted-foreground">{portfolio[0].name} · {portfolio[0].location}</p>
                  </div>
                  <Button asChild variant="outline"><Link href={`/properties/${portfolio[0].id}/scene`}>Open Scene Studio <ArrowRight aria-hidden="true" /></Link></Button>
                </CardContent>
              </Card>
              <Card className="shadow-sm">
                <CardContent className="p-5 sm:p-6">
                  <h2 className="mb-3 text-lg font-bold">Quick actions</h2>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm"><Link href="/properties">Browse properties</Link></Button>
                    <Button asChild variant="outline" size="sm"><Link href="/documentation">Read the scene guide</Link></Button>
                  </div>
                </CardContent>
              </Card>
            </section>
          )}

        <section id="portfolio" aria-labelledby="portfolio-heading" className="scroll-mt-6">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="portfolio-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">Property portfolio</h2>
              <p className="mt-1 text-sm text-muted-foreground">Open a property or go straight to Scene Studio.</p>
            </div>
            <Button variant="outline" asChild><Link href="/properties">All properties <ArrowRight aria-hidden="true" /></Link></Button>
          </div>
          {properties.isPending && <p role="status" className="text-muted-foreground">Loading properties…</p>}
          {properties.isError && <p role="alert" className="text-destructive">Couldn’t load the portfolio.</p>}
          {properties.isSuccess && !portfolio.length && <p className="rounded-lg border p-6">No properties have been added yet.</p>}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {portfolio.slice(0, 3).map((property) => (
              <Card key={property.id} className="overflow-hidden shadow-none">
                <Link href={`/properties/${property.id}`} aria-label={`Open ${property.name}`}
                  className="group relative block aspect-[16/8.5] overflow-hidden bg-muted">
                  <Building2 aria-hidden="true" className="absolute left-6 top-6 size-8 text-muted-foreground" />
                  {property.imageUrl && (
                    <img src={property.imageUrl} loading="lazy" alt=""
                      onError={(event) => { event.currentTarget.hidden = true; }}
                      className="relative size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
                  )}
                </Link>
                <CardContent className="space-y-4 p-5">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">{property.type}</p>
                    <h3 className="mt-1 text-xl font-bold tracking-tight">{property.name}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin aria-hidden="true" className="size-3.5" />{property.location}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-t pt-4">
                    <Button size="sm" variant="outline" asChild><Link href={`/properties/${property.id}`}>Open property</Link></Button>
                    <Button size="sm" variant="ghost" className="text-primary" asChild>
                      <Link href={`/properties/${property.id}/scene`} aria-label={`Scene Studio for ${property.name}`}>
                        <Layers3 aria-hidden="true" /> Scene Studio
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section aria-labelledby="developments-heading" className="border-t pt-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <h2 id="developments-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">Development projects</h2>
            <Button asChild variant="outline"><Link href="/projects">All projects <ArrowRight aria-hidden="true" /></Link></Button>
          </div>
          {projects.isPending && <p role="status" className="text-muted-foreground">Loading projects…</p>}
          {projects.isError && <p role="alert" className="text-destructive">Couldn’t load development projects.</p>}
          {projects.isSuccess && !developments.length && <p className="rounded-lg border p-5">No development projects yet.</p>}
          <ul className="divide-y overflow-hidden rounded-lg border bg-card">
            {developments.slice(0, 4).map((project) => {
              const property = portfolio.find(({ id }) => id === project.propertyId);
              return (
                <li key={project.id} className="flex flex-wrap items-center justify-between gap-3 p-5">
                  <div>
                    <p className="font-bold">{project.name}</p>
                    <p className="text-sm text-muted-foreground">{property?.name ?? project.status}</p>
                  </div>
                  {property && <Button size="sm" variant="outline" asChild><Link href={`/properties/${property.id}`}>Open property</Link></Button>}
                </li>
              );
            })}
          </ul>
        </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
