import Pilot from "@/features/room/Pilot";
import { Link, useParams } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import NotFound from "@/pages/not-found";

type Section = { title: string; text: string };
type Page = { title: string; intro: string; sections: Section[]; links?: [string, string][] };

const pages: Record<string, Page> = {
  documentation: {
    title: "Documentation",
    intro: "Create a property scene and publish it from ARRE’s demo workspace.",
    sections: [
      { title: "Open Scene Studio", text: "Select Properties from the navigation, open a property, then select Scene Studio. Projects linked to a property also link directly to its studio." },
      { title: "Upload and edit the scene", text: "Upload a self-contained GLB up to 25 MB. Orbit the model to frame a starting view, then save it as the starting point. Enter a hotspot label and select a surface on the model to place it." },
      { title: "Save or publish", text: "Save draft keeps changes in the studio. Publish scene updates the snapshot available through View published scene. Draft edits remain separate until you publish again." },
      { title: "Request a model", text: "Select the source material, then describe the spaces and level of detail you need. The brief is saved to the property in this preview. Model requests do not notify a production team yet." },
    ],
    links: [["/viewer", "Open the viewer"], ["/api-reference", "Read the API reference"]],
  },
  "api-reference": {
    title: "API Reference",
    intro: "The current Scene Studio API is available in the private demo workspace. Its routes and access model may change before an external API is released.",
    sections: [
      { title: "GET /api/properties/{propertyId}/scene/manifest", text: "Returns the current published scene or 404 when the property has no published scene. The manifest contains a schema version, revision, property ID, model URL and checksum, optional viewpoint, and hotspot positions." },
      { title: "GET /api/properties/{propertyId}/scene/model/{sha256}", text: "Returns the associated GLB as model/gltf-binary when the model is referenced by that property’s draft or published scene." },
      { title: "Scene coordinates", text: "Positions are right-handed, Y-up coordinates in meters. A client should resolve relative model URLs against the preview origin and apply coordinate conversion for its engine." },
    ],
    links: [["/documentation", "Scene Studio documentation"]],
  },
  help: {
    title: "Help Center",
    intro: "Troubleshoot the ARRE preview and Scene Studio.",
    sections: [
      { title: "My model will not upload", text: "Export a glTF 2.0 binary GLB with embedded buffers and textures. The preview accepts files up to 25 MB. For LiDAR, Revit or blueprints, use the model-request brief to describe your source materials." },
      { title: "The 3D model is blank", text: "Try a browser with WebGL enabled and a GLB exported with standard meshes and textures. If the scene opens but lacks your latest changes, publish the draft again." },
      { title: "The preview shows 503", text: "The preview depends on the Codex development server. If the environment has stopped, restart it from the ARRE checkout with npm run preview and reload the preview." },
    ],
    links: [["/documentation", "Open documentation"], ["/contact", "Contact Us"]],
  },
  contact: {
    title: "Contact Us",
    intro: "ARRE’s contact details and social profiles are being prepared for launch.",
    sections: [
      { title: "Demo and sales inquiries", text: "Use your agenda to outline the site, data and decision for the pilot." },
      { title: "Support", text: "For this workspace preview, use the Help Center for model upload and viewing guidance." },
    ],
    links: [["/help", "Open the Help Center"]],
  },
  settings: {
    title: "Settings",
    intro: "This preview uses a shared demo workspace. Account controls will be available when customer sign-in is connected.",
    sections: [
      { title: "Profile and security", text: "Planned controls include name, email, sign-in methods, and account recovery." },
      { title: "Workspace and members", text: "Workspace owners will manage the organization name, team invitations, roles, and default scene visibility." },
      { title: "Plan and billing", text: "Billing administrators will be able to review the workspace plan, trial status, payment method, and invoices." },
      { title: "Notifications", text: "Team invitations, publishing updates, model-request updates, and billing reminders will have separate preferences where appropriate." },
    ],
    links: [["/documentation", "Open documentation"]],
  },
  privacy: {
    title: "Privacy Policy",
    intro: "Draft for launch review. This page does not describe a live customer service.",
    sections: [
      { title: "Information in scope", text: "The production policy will cover account and workspace information, uploaded property models and source files, billing metadata, support correspondence, and service logs." },
      { title: "Use and sharing", text: "Document what each category is used for, who can access customer assets, which service providers receive data, and how publication and sharing affect visibility." },
      { title: "Retention and rights", text: "Confirm where data is hosted, retention and deletion periods, the responsible legal entity, and the channel for access, correction, or deletion requests before publishing the policy." },
    ],
  },
  terms: {
    title: "Terms of Service",
    intro: "Draft for launch review. These topics will be developed into the service agreement before registration or checkout goes live.",
    sections: [
      { title: "Accounts and acceptable use", text: "Define who can register, responsibilities of workspace administrators, acceptable use, and how suspension or termination works." },
      { title: "Ownership of content", text: "Set out rights to uploaded models, floor plans, maps and scans, permission to process them, and how customers control shared or published scenes." },
      { title: "Plans and subscriptions", text: "Confirm trial terms, auto-renewal disclosures, taxes, refunds, cancellation, and access to stored assets after a plan ends. Confirm the legal entity and applicable jurisdiction." },
    ],
  },
  cookies: {
    title: "Cookie Policy",
    intro: "Draft for launch review. The final notice will reflect the production site’s actual storage and tracking.",
    sections: [
      { title: "Essential storage", text: "Inventory browser cookies and storage used for sign-in, session security, workspace preferences, and any payment or consent flows." },
      { title: "Analytics and optional tools", text: "Record the provider, purpose and duration of any optional analytics or marketing technology. Add choices and consent controls where needed before enabling those tools." },
    ],
  },
};

export default function SitePage() {
  const { page } = useParams<{ page: string }>();
  const content = Object.hasOwn(pages, page) ? pages[page] : undefined;
  if (!content) return <NotFound />;
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="mx-auto w-full max-w-3xl px-5 py-10 sm:px-8 sm:py-16">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{content.title}</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{content.intro}</p>
        {page==="contact"&&<Pilot/>}
        <div className="mt-8">
          {content.sections.map(({ title, text }) => (
            <section key={title} className="border-t py-5">
              <h2 className="break-words text-lg font-bold">{title}</h2>
              <p className="mt-2 leading-relaxed text-muted-foreground">{text}</p>
            </section>
          ))}
        </div>
        {content.links && (
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
            {content.links.map(([href, label]) => <Link key={href} href={href} className="text-sm font-semibold text-primary underline underline-offset-4">{label}</Link>)}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
