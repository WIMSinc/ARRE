import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Project, TimelineEvent } from "@shared/schema";

interface ProjectTimelineProps {
  events: TimelineEvent[];
  projects?: Project[];
  onToggle?: (event: TimelineEvent) => void;
  isSaving?: boolean;
}

const filters = [{ value: "all", label: "All" }, { value: "open", label: "Open" }, { value: "completed", label: "Completed" }] as const;
const dates = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" });

export default function ProjectTimeline({ events, projects, onToggle, isSaving }: ProjectTimelineProps) {
  const [filter, setFilter] = useState<(typeof filters)[number]["value"]>("all");
  const today = new Date().toISOString().slice(0, 10);
  const filtered = events.filter((event) => filter === "all" || event.completed === (filter === "completed"))
    .sort((a, b) => Number(a.completed) - Number(b.completed) || new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <section className="rounded-lg border bg-card p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Project timeline</h2>
        <div className="flex flex-wrap gap-1" aria-label="Filter milestones">
          {filters.map(({ value, label }) => (
            <Button key={value} variant={filter === value ? "secondary" : "ghost"} size="sm"
              aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</Button>
          ))}
        </div>
      </div>
      {filtered.length === 0 ? <p className="py-3 text-sm text-muted-foreground">No milestones match this view.</p> : (
        <ol className="divide-y">
          {filtered.map((event) => {
            const date = new Date(event.date);
            const validDate = Number.isFinite(date.getTime());
            const day = validDate ? date.toISOString().slice(0, 10) : "";
            const overdue = !event.completed && day && day < today;
            const project = projects?.find(({ id }) => event.projectId === id);
            return (
              <li key={event.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0 break-words">
                  <p className="font-semibold">{event.title}</p>
                  {(project || event.description) && <p className="text-sm text-muted-foreground">{project?.name ?? event.description}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {validDate && <time dateTime={day} className="text-sm text-muted-foreground">{dates.format(date)}</time>}
                  <Badge variant={overdue ? "destructive" : "outline"}>{event.completed ? "Completed" : overdue ? "Overdue" : "Open"}</Badge>
                  {onToggle && <Button variant="outline" size="sm" disabled={isSaving}
                    aria-label={`${event.completed ? "Reopen" : "Complete"} ${event.title}`}
                    onClick={() => onToggle(event)}>{event.completed ? "Reopen" : "Complete"}</Button>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
