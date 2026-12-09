import { useState } from "react";
import { Link } from "wouter";
import { Building2, LayoutDashboard, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import SidebarNavigation from "@/components/SidebarNavigation";

export default function MobileNavigation() {
  const [open, setOpen] = useState(false);
  return (
    <nav aria-label="Mobile portal" className="flex shrink-0 justify-around border-t bg-white px-2 py-1 md:hidden">
      <Button asChild variant="ghost"><Link href="/operations"><LayoutDashboard aria-hidden="true" /> Dashboard</Link></Button>
      <Button asChild variant="ghost"><Link href="/properties"><Building2 aria-hidden="true" /> Properties</Link></Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild><Button variant="ghost"><Menu aria-hidden="true" /> More</Button></SheetTrigger>
        <SheetContent side="left" className="flex w-72 flex-col gap-1 p-0">
          <SheetHeader className="px-4 pb-1 pt-5">
            <SheetTitle>Client portal</SheetTitle>
            <SheetDescription className="sr-only">Navigate the ARRE client portal.</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1"><SidebarNavigation mobile onNavigate={() => setOpen(false)} /></div>
        </SheetContent>
      </Sheet>
    </nav>
  );
}
