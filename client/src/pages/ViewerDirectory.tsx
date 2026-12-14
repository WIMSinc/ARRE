import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import PortalLayout from "@/components/PortalLayout";
import { Button } from "@/components/ui/button";
import { willowbrookQuery } from "@/features/digital-twin/WillowbrookDemo";
import type { TwinProject } from "@shared/digital-twin";
import type { Property } from "@shared/schema";

export default function ViewerDirectory() {
  const willowbrook = useQuery<TwinProject>({ queryKey: willowbrookQuery });
  const properties = useQuery<Property[]>({ queryKey: ["/api/properties"] });
  return (
    <PortalLayout>
      <main className="flex-1 overflow-auto px-5 py-8 sm:px-8">
        <div className="mx-auto max-w-5xl">
        <h1 className="text-4xl font-bold tracking-tight">VR/AR Viewer</h1>
        <p className="mb-7 mt-3 text-muted-foreground">Choose a property to prepare a scene or open its published web tour from Scene Studio.</p>
        <section className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"><div><h2 className="font-bold">Harbor Square</h2><p className="text-sm text-muted-foreground">Interactive sample · Compare two development plans</p></div><Button asChild variant="outline"><Link href="/">Explore sample <ArrowRight aria-hidden="true" /></Link></Button></section>
        {willowbrook.data && (
          <section className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 p-4">
            <div><h2 className="font-bold">{willowbrook.data.name} digital twin</h2><p className="text-sm text-muted-foreground">{willowbrook.data.location}</p></div>
            <Button asChild><Link href="/demos/willowbrook">Open digital twin <ArrowRight aria-hidden="true" /></Link></Button>
          </section>
        )}
        {properties.isPending && <p role="status">Loading properties…</p>}
        {properties.isError && <p role="alert" className="text-destructive">Properties could not be loaded.</p>}
        {properties.data?.length === 0 && <p>No properties are available.</p>}
        {Boolean(properties.data?.length) && (
          <ul className="divide-y rounded-lg border">
            {properties.data?.map((property) => (
              <li key={property.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-bold">{property.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{property.location}</p>
                </div>
                <Button variant="outline" asChild>
                  <Link href={`/properties/${property.id}/scene`} aria-label={`Scene Studio for ${property.name}`}>
                    Scene Studio <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
        </div>
      </main>
    </PortalLayout>
  );
}
