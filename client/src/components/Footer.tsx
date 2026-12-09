import { Link } from "wouter";
import { Mail } from "lucide-react";
import logo from "@/assets/arre-brand.png";

const sections = [
  { title: "Platform", links: [["/operations", "Client Portal"], ["/projects", "Projects"], ["/viewer", "VR/AR Viewer"], ["/settings", "Settings"]] },
  { title: "Resources", links: [["/documentation", "Documentation"], ["/api-reference", "API Reference"], ["/help", "Help Center"], ["/privacy", "Privacy Policy"]] },
];

export default function Footer() {
  return (
    <footer className="mt-auto border-t bg-white">
      <div className="mx-auto max-w-[85rem] px-5 py-9 sm:px-8 sm:py-12">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" aria-label="ARRE dashboard" className="inline-flex items-center gap-3 font-bold">
              <img src={logo} alt="" className="size-9 rounded-lg" /> ARRE
            </Link>
            <p className="mt-4 max-w-64 text-sm leading-relaxed text-muted-foreground">
              Mixed reality for commercial real estate. Prepare and share immersive property tours.
            </p>
          </div>
          {sections.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <h2 className="mb-4 text-sm font-bold">{title}</h2>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                {links.map(([href, label]) => (
                  <li key={href}><Link href={href} className="hover:text-primary hover:underline">{label}</Link></li>
                ))}
              </ul>
            </nav>
          ))}
          <div className="col-span-2 md:col-span-1">
            <h2 className="mb-4 text-sm font-bold">Contact Us</h2>
            <Link href="/contact" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary hover:underline">
              <Mail aria-hidden="true" className="size-4 text-primary" /> Contact ARRE
            </Link>
          </div>
        </div>
        <div className="mt-9 flex flex-wrap justify-between gap-4 border-t pt-6 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} ARRE. All rights reserved.</p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/terms" className="hover:text-primary hover:underline">Terms of Service</Link>
            <Link href="/privacy" className="hover:text-primary hover:underline">Privacy Policy</Link>
            <Link href="/cookies" className="hover:text-primary hover:underline">Cookie Policy</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
