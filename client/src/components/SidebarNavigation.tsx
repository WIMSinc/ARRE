import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard, Building2, FolderKanban, Axis3d, BarChartHorizontal,
  Users, TrendingUp, DollarSign, FileText, Video, CalendarDays,
  FileBarChart, BarChart3, CreditCard, ChevronDown, Database,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Property } from "@shared/schema";

const sections = [
  { label: "", links: [
    { icon: LayoutDashboard, label: "Dashboard", href: "/operations" },
    { icon: BarChartHorizontal, label: "Scenario studio", href: "/scenarios" },
    { icon: Building2, label: "Properties", href: "/properties" },
    { icon: FolderKanban, label: "Projects", href: "/projects" },
    { icon: Axis3d, label: "3D Models", href: "/models" },
  ] },
  { label: "Sales & CRM", links: [
    { icon: Users, label: "Lead CRM", href: "/leads" },
    { icon: TrendingUp, label: "Deal Pipeline", href: "/deals" },
    { icon: DollarSign, label: "Offer Management", href: "/offers" },
  ] },
  { label: "Client Experience", links: [
    { icon: Video, label: "Virtual Tours", href: "/viewer" },
    { icon: CalendarDays, label: "Calendar", href: "/calendar" },
    { icon: FileBarChart, label: "Reports", href: "/reports" },
  ] },
  { label: "Intelligence", links: [
    { icon: BarChart3, label: "Market Data", href: "/market-data" },
    { icon: Database, label: "Data Integrations", href: "/data-integrations" },
    { icon: BarChartHorizontal, label: "Analytics", href: "/analytics" },
  ] },
  { label: "Operations", links: [
    { icon: FileText, label: "Document Vault", href: "/documents" },
    { icon: CreditCard, label: "Subscription", href: "/subscription" },
  ] },
];

export default function SidebarNavigation({ mobile = false, onNavigate }: { mobile?: boolean; onNavigate?: () => void }) {
  const [location] = useLocation();
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const { data: recentProperties } = useQuery({
    queryKey: ["/api/properties"],
    select: (data: Property[]) => [...data].sort((a, b) =>
      new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime() || b.id - a.id
    ).slice(0, 3),
  });

  return (
    <aside className={mobile ? "h-full min-h-0" : "hidden w-56 shrink-0 border-r bg-white md:block xl:w-60"}>
      <ScrollArea className="h-full px-3 py-4">
        <nav aria-label="Client portal" className="space-y-3">
          {sections.map(({ label, links }) => {
            const open = !collapsed.includes(label);
            return (
              <div key={label}>
                {label && (
                  <button type="button" aria-expanded={open}
                    className="flex w-full items-center justify-between rounded px-2 py-2 text-left text-xs font-bold uppercase tracking-wide text-muted-foreground hover:bg-muted"
                    onClick={() => setCollapsed((current) => open ? current.filter((name) => name !== label) : [...current, label])}>
                    {label}<ChevronDown aria-hidden="true" className={`size-3 ${open ? "" : "-rotate-90"}`} />
                  </button>
                )}
                {open && <ul className="space-y-0.5">
                  {links.map(({ href, label, icon: Icon }) => {
                    const active = location === href || location.startsWith(href + "/") || (href === "/viewer" && location === "/open-houses");
                    return (
                      <li key={href}>
                        <Link href={href} onClick={onNavigate} aria-current={active ? "page" : undefined}
                          className={`flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium ${active ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-muted"}`}>
                          <Icon aria-hidden="true" className="size-4 shrink-0" />{label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>}
              </div>
            );
          })}
          {!!recentProperties?.length && (
            <div className="border-t pt-3">
              <h2 className="px-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Recent properties</h2>
              <ul className="mt-1">
                {recentProperties.map((property) => (
                  <li key={property.id}>
                    <Link href={`/properties/${property.id}`} onClick={onNavigate} className="flex items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-muted">
                      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-primary" /><span className="truncate">{property.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </nav>
      </ScrollArea>
    </aside>
  );
}
