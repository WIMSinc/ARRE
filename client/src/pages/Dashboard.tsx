import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { ArrowRight, Box, Building2, FolderKanban } from "lucide-react";
import PortalLayout from "@/components/PortalLayout";
import ProjectTimeline from "@/components/ProjectTimeline";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest } from "@/lib/queryClient";
import type { Project, Property, Stats, TimelineEvent } from "@shared/schema";

function WorkspaceDashboard({ analytics }: { analytics: boolean }) {
  const client = useQueryClient();
  const stats = useQuery<Stats>({ queryKey: ["/api/stats"] });
  const projects = useQuery<Project[]>({ queryKey: ["/api/projects"] });
  const properties = useQuery<Property[]>({ queryKey: ["/api/properties"], enabled: !analytics });
  const events = useQuery<TimelineEvent[]>({ queryKey: ["/api/timeline-events"] });
  const [projectId, setProjectId] = useState("");
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [notice, setNotice] = useState("");
  const visibleEvents = (events.data ?? []).filter((event) => !projectId || event.projectId === Number(projectId));

  const mutation = useMutation({
    mutationFn: async (action: { event: TimelineEvent } | { date: string }) => {
      if ("event" in action) {
        await apiRequest("PATCH", `/api/timeline-events/${action.event.id}`, { completed: !action.event.completed });
        return action.event.completed ? "Milestone reopened." : "Milestone completed.";
      }
      await apiRequest("POST", "/api/timeline-events", {
        title: title.trim(), date: action.date, projectId: Number(projectId), completed: false,
      });
      return "Milestone added.";
    },
    onSuccess: async (message, action) => {
      setNotice(message);
      if ("date" in action) {
        setTitle("");
        setDeadline("");
        setAdding(false);
      }
      await client.invalidateQueries({ predicate: ({ queryKey }) =>
        typeof queryKey[0] === "string" && queryKey[0].startsWith("/api/timeline-events") });
    },
  });

  function addMilestone(event: FormEvent) {
    event.preventDefault();
    if (!projectId || !title.trim() || !deadline || mutation.isPending) return;
    const date = new Date(deadline + "T00:00:00.000Z");
    if (Number.isFinite(date.getTime())) mutation.mutate({ date: date.toISOString() });
  }

  return (
    <PortalLayout>
      <main className="flex-1 overflow-auto px-4 py-6 sm:px-7 sm:py-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <header className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">{analytics ? "Analytics" : "Client Portal"}</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {analytics ? "Portfolio counts and milestone completion from the current workspace." : "Manage properties, development projects, and milestones."}
              </p>
            </div>
            {!analytics && <Button asChild variant="outline"><Link href="/projects">View projects <ArrowRight aria-hidden="true" /></Link></Button>}
          </header>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { title: "Active properties", value: stats.data?.activeProperties, icon: Building2 },
              { title: "Active projects", value: stats.data?.activeProjects, icon: FolderKanban },
              { title: "Model records", value: stats.data?.models3d, icon: Box },
            ].map(({ title, value, icon: Icon }) => (
              <Card key={title} className="shadow-none">
                <CardContent className="flex items-start justify-between p-4">
                  <div><p className="text-sm text-muted-foreground">{title}</p><p className="mt-1 text-2xl font-bold">{value ?? "—"}</p></div>
                  <Icon aria-hidden="true" className="size-8 rounded-md bg-accent p-2 text-primary" />
                </CardContent>
              </Card>
            ))}
          </div>
          {stats.isError && <p role="alert" className="text-sm text-destructive">Portfolio counts could not be loaded.</p>}
          {analytics ? (
            <Card className="shadow-none">
              <CardHeader><CardTitle>Milestones</CardTitle></CardHeader>
              <CardContent>
                {events.isPending && <p role="status">Loading milestone counts…</p>}
                {events.isError && <p role="alert">Milestone counts could not be loaded.</p>}
                {events.data && <p>{events.data.filter(({ completed }) => completed).length} of {events.data.length} milestones completed.</p>}
              </CardContent>
            </Card>
          ) : (
            <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <section aria-label="Milestone planning" className="space-y-3">
                <div className="flex flex-wrap items-end gap-3">
                  <div className="grid min-w-48 flex-1 gap-1.5">
                    <Label htmlFor="timeline-project">Timeline project</Label>
                    <select id="timeline-project" value={projectId} disabled={!projects.data?.length}
                      onChange={(event) => { setProjectId(event.target.value); setAdding(false); setNotice(""); }}
                      className="h-10 rounded-md border bg-white px-3 text-sm">
                      <option value="">All projects</option>
                      {projects.data?.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
                    </select>
                  </div>
                  <Button variant="outline" disabled={!projectId || mutation.isPending} aria-expanded={adding}
                    onClick={() => setAdding((value) => !value)}>{adding ? "Cancel" : "Add milestone"}</Button>
                </div>
                {projects.isError && <p role="alert" className="text-sm text-destructive">Projects could not be loaded.</p>}
                {adding && (
                  <form onSubmit={addMilestone} className="space-y-3 rounded-lg border p-4">
                    <div className="grid gap-1.5"><Label htmlFor="milestone-title">Milestone name</Label>
                      <Input id="milestone-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} required />
                    </div>
                    <div className="grid gap-1.5"><Label htmlFor="milestone-date">Target date</Label>
                      <Input id="milestone-date" type="date" value={deadline} onChange={(event) => setDeadline(event.target.value)} required />
                    </div>
                    <Button type="submit" disabled={!title.trim() || !deadline || mutation.isPending}>Save milestone</Button>
                  </form>
                )}
                {notice && !mutation.isPending && !mutation.isError && <p role="status" className="text-sm">{notice}</p>}
                {mutation.isError && <p role="alert" className="text-sm text-destructive">The milestone could not be saved. Try again.</p>}
                {events.isPending && <p role="status">Loading milestones…</p>}
                {events.isError && <p role="alert" className="text-destructive">Milestones could not be loaded.</p>}
                {events.data && <ProjectTimeline events={visibleEvents} projects={projects.data}
                  onToggle={(event) => mutation.mutate({ event })} isSaving={mutation.isPending} />}
              </section>
              <Card className="shadow-none">
                <CardHeader><CardTitle>Property shortcuts</CardTitle></CardHeader>
                <CardContent className="grid gap-3">
                  {properties.isError && <p role="alert" className="text-sm">Properties could not be loaded.</p>}
                  {properties.data?.slice(0, 4).map((property) => (
                    <div key={property.id} className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
                      <Link href={`/properties/${property.id}`} className="text-sm font-semibold hover:underline">{property.name}</Link>
                      <Link href={`/properties/${property.id}/scene`} className="text-sm text-primary hover:underline">Scene Studio</Link>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>
    </PortalLayout>
  );
}

export default function Dashboard() {
  return <WorkspaceDashboard analytics={false} />;
}

export function WorkspaceAnalytics() {
  return <WorkspaceDashboard analytics />;
}
