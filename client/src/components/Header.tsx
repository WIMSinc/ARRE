import { Link, useLocation } from "wouter";
import { Building2, FolderKanban, Glasses, LayoutDashboard, Menu, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import logo from "@/assets/arre-brand.png";

const destinations = [
  { href: "/portfolio", label: "Portfolio", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/viewer", label: "VR/AR Viewer", icon: Glasses },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Header() {
  const [location] = useLocation();
  const isActive = (href: string) => location === href ||
    (href === "/viewer" && location.endsWith("/scene"));

  return (
    <header className="relative z-30 shrink-0 border-b bg-white">
      <div className="mx-auto flex h-16 max-w-[85rem] items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-3 font-bold" aria-label="ARRE home">
          <img src={logo} alt="" className="size-9 rounded-lg object-contain" />
          <span>ARRE</span>
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {destinations.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined}
              className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold transition-colors ${isActive(href) ? "bg-muted text-foreground" : "hover:bg-muted"}`}>
              <Icon aria-hidden="true" className="size-4" />{label}
            </Link>
          ))}
        </nav>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Open navigation"><Menu aria-hidden="true" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {destinations.map(({ href, label, icon: Icon }) => (
              <DropdownMenuItem key={href} asChild className="md:hidden">
                <Link href={href}><Icon aria-hidden="true" />{label}</Link>
              </DropdownMenuItem>
            ))}
            <DropdownMenuItem asChild><Link href="/properties"><Building2 aria-hidden="true" />Properties</Link></DropdownMenuItem>
            <DropdownMenuItem asChild><Link href="/operations"><LayoutDashboard aria-hidden="true" />Client Portal</Link></DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
