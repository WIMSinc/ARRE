import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Box, ClipboardList, ExternalLink, Upload } from "lucide-react";
import { Link, useParams, useSearch } from "wouter";
import PortalLayout from "@/components/PortalLayout";
import SceneCanvas from "@/components/SceneCanvas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest } from "@/lib/queryClient";
import { maxModelBytes, modelSources, type ModelRequest, type SceneManifest, type SceneWorkspace } from "@shared/scene";
import type { Property } from "@shared/schema";

function message(error: Error) {
  const body = error.message.indexOf("{");
  if (body >= 0) {
    try {
      const parsed = JSON.parse(error.message.slice(body));
      if (typeof parsed.message === "string") return parsed.message;
    } catch {
      return error.message;
    }
  }
  return error.message;
}

function SceneEditor({ endpoint, draft, published, refresh }: {
  endpoint: string;
  draft: SceneManifest;
  published: SceneManifest | null;
  refresh: () => Promise<void>;
}) {
  const [title, setTitle] = useState(draft.title);
  const [viewpoint, setViewpoint] = useState(draft.viewpoint);
  const [hotspots, setHotspots] = useState(draft.hotspots);
  const [hotspotLabel, setHotspotLabel] = useState("");
  const [placing, setPlacing] = useState(false);
  const [notice, setNotice] = useState("");
  const dirty = title !== draft.title || viewpoint !== draft.viewpoint || hotspots !== draft.hotspots;
  const update = useMutation({
    mutationFn: async (action: "save" | "publish") => {
      let revision = draft.revision;
      if (dirty) {
        const response = await apiRequest("PUT", endpoint + "/draft", { title, viewpoint, hotspots, revision });
        revision = ((await response.json()) as SceneManifest).revision;
      }
      if (action === "publish") await apiRequest("POST", endpoint + "/publish", { revision });
      return action;
    },
    onSuccess: async (action) => {
      setNotice(action === "publish" ? "Scene published." : "Draft saved.");
      await refresh();
    },
    onError: async (error) => {
      if (error.message.startsWith("409:")) return;
      await refresh();
    },
  });

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
        <CardTitle><h2>Scene draft</h2></CardTitle>
        <Badge variant="outline">{published?.revision === draft.revision && !dirty ? "Published" : "Draft changes"}</Badge>
      </CardHeader>
      <CardContent className="space-y-5">
        <SceneCanvas key={draft.model.sha256} url={draft.model.url} viewpoint={viewpoint} hotspots={hotspots}
          onCapture={setViewpoint}
          onPlace={placing ? (position) => {
            setHotspots((current) => [...current, { label: hotspotLabel.trim(), position }]);
            setHotspotLabel("");
            setPlacing(false);
          } : undefined}
        />
        <div className="grid gap-2">
          <Label htmlFor="scene-title">Scene title</Label>
          <Input id="scene-title" maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} />
        </div>
        <div className="space-y-3">
          <div className="grid gap-2">
            <Label htmlFor="hotspot-label">Hotspot label</Label>
            <div className="flex flex-wrap items-center gap-2">
              <Input id="hotspot-label" className="flex-1 min-w-32" maxLength={80} value={hotspotLabel}
                onChange={(event) => {
                  setHotspotLabel(event.target.value);
                  setPlacing(false);
                }} />
              <Button variant="outline" disabled={!hotspotLabel.trim() || hotspots.length >= 30}
                onClick={() => setPlacing(!placing)}>{placing ? "Cancel placement" : "Place hotspot"}</Button>
            </div>
            {placing && <p role="status" className="text-sm text-muted-foreground">Click or tap a surface on the model.</p>}
          </div>
          {hotspots.length > 0 && (
            <ul className="divide-y rounded-md border px-3">
              {hotspots.map((hotspot, index) => (
                <li key={index} className="flex items-center justify-between gap-2 py-1 text-sm">
                  {hotspot.label}
                  <Button size="sm" variant="ghost" aria-label={`Remove ${hotspot.label}`}
                    onClick={() => setHotspots((current) => current.filter((_, item) => item !== index))}>Remove</Button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t pt-4">
          <Button variant="outline" disabled={!dirty || !title.trim() || update.isPending} onClick={() => update.mutate("save")}>Save draft</Button>
          <Button disabled={!title.trim() || update.isPending || (!dirty && published?.revision === draft.revision)}
            onClick={() => update.mutate("publish")}>Publish scene</Button>
          {update.isPending && <span role="status" className="text-sm">Saving…</span>}
          {notice && !update.isPending && !update.isError && <span role="status" className="text-sm">{notice}</span>}
          {update.isError && <p role="alert" className="w-full text-sm text-destructive">{message(update.error)}</p>}
          {update.isError && update.error.message.startsWith("409:") && <Button variant="ghost" onClick={() => void refresh()}>Reload draft</Button>}
        </div>
      </CardContent>
    </Card>
  );
}

function Workspace({ endpoint, property, data, refresh }: {
  endpoint: string;
  property: Property;
  data: SceneWorkspace;
  refresh: () => Promise<void>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [source, setSource] = useState<ModelRequest["source"]>("blueprint");
  const [brief, setBrief] = useState("");
  const upload = useMutation({
    mutationFn: async (selected: File) => {
      if (!/\.glb$/i.test(selected.name) || selected.size > maxModelBytes) {
        throw new Error("Select a .glb file of 25 MB or less.");
      }
      const params = new URLSearchParams({ name: selected.name, revision: String(data.draft?.revision ?? 0) });
      const response = await fetch(`${endpoint}/model?${params}`, {
        method: "POST", headers: { "Content-Type": "model/gltf-binary" }, body: selected,
      });
      if (!response.ok) throw new Error(`${response.status}: ${await response.text()}`);
    },
    onSuccess: async () => {
      setFile(null);
      setFileInputKey((current) => current + 1);
      await refresh();
    },
    onError: async (error) => {
      if (error.message.startsWith("409:")) await refresh();
    },
  });
  const request = useMutation({
    mutationFn: () => apiRequest("POST", endpoint + "/requests", { source, brief }),
    onSuccess: async () => {
      setBrief("");
      await refresh();
    },
  });

  function submitModel(event: FormEvent) {
    event.preventDefault();
    if (!file || upload.isPending) return;
    if (data.draft && !window.confirm("Replace the draft model and reset its viewpoint and hotspots?")) return;
    upload.mutate(file);
  }

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <section aria-label="Scene" className="min-w-0 space-y-5">
        {data.published && (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-medium">{data.published.title}</p>
                <p className="text-sm text-muted-foreground">Published revision {data.published.revision}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" asChild><Link href={`/properties/${property.id}/scene?view=published`}>View published scene</Link></Button>
                <Button variant="ghost" asChild><a href={endpoint + "/manifest"} target="_blank" rel="noreferrer">Manifest <ExternalLink className="ml-2 size-4" /></a></Button>
              </div>
            </CardContent>
          </Card>
        )}
        {data.draft ? (
          <SceneEditor key={data.draft.revision} draft={data.draft} published={data.published} endpoint={endpoint} refresh={refresh} />
        ) : (
          <Card>
            <CardContent className="grid min-h-64 place-items-center p-8 text-center">
              <div className="max-w-xs">
                <Box className="mx-auto mb-3 size-9 text-primary" />
                <h2 className="text-lg font-semibold">No scene yet</h2>
                <p className="mt-1 text-sm text-muted-foreground">Upload a GLB to set a viewpoint, place hotspots and publish a scene for this property.</p>
              </div>
            </CardContent>
          </Card>
        )}
      </section>
      <aside aria-label="Model intake" className="min-w-0 space-y-5">
        <Card>
          <CardHeader><CardTitle><h2 className="flex items-center gap-2"><Upload aria-hidden="true" className="size-5" /> Upload a model</h2></CardTitle></CardHeader>
          <CardContent>
            <form className="grid gap-3" onSubmit={submitModel}>
              <Label htmlFor="model-file">GLB file</Label>
              <Input key={fileInputKey} id="model-file" type="file" accept=".glb,model/gltf-binary"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
              <p className="text-xs text-muted-foreground">Self-contained GLB, up to 25 MB.</p>
              <Button type="submit" disabled={!file || upload.isPending}>
                {upload.isPending ? "Uploading…" : data.draft ? "Replace draft model" : "Upload to draft"}
              </Button>
              {upload.isSuccess && <p role="status" className="text-sm">Model uploaded to draft.</p>}
              {upload.isError && <p role="alert" className="text-sm text-destructive">{message(upload.error)}</p>}
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle><h2 className="flex items-center gap-2"><ClipboardList aria-hidden="true" className="size-5" /> Request a model</h2></CardTitle></CardHeader>
          <CardContent>
            <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); if (!request.isPending) request.mutate(); }}>
              <Label htmlFor="model-source">Source material</Label>
              <select id="model-source" className="h-10 rounded-md border bg-background px-3 text-sm"
                value={source} onChange={(event) => setSource(event.target.value as ModelRequest["source"])}>
                {Object.entries(modelSources).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <Label htmlFor="model-brief">Model brief</Label>
              <Textarea id="model-brief" minLength={10} maxLength={2000} required rows={4} value={brief}
                onChange={(event) => setBrief(event.target.value)} placeholder="Describe the spaces and level of detail you need." />
              <Button type="submit" variant="outline" disabled={brief.trim().length < 10 || request.isPending}>
                {request.isPending ? "Saving…" : "Save model request"}
              </Button>
              {request.isSuccess && <p role="status" className="text-sm">Request saved to this property.</p>}
              {request.isError && <p role="alert" className="text-sm text-destructive">{message(request.error)}</p>}
            </form>
            {data.requests.length > 0 && (
              <ul className="mt-4 space-y-3 border-t pt-4">
                {data.requests.map((item) => (
                  <li key={item.id} className="text-sm">
                    <p className="font-medium">{modelSources[item.source]}</p>
                    <p className="whitespace-pre-wrap break-words text-muted-foreground">{item.brief}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}

export default function SceneStudio() {
  const { id } = useParams<{ id: string }>();
  const publishedView = new URLSearchParams(useSearch()).get("view") === "published";
  const endpoint = `/api/properties/${id}/scene`;
  const client = useQueryClient();
  const property = useQuery<Property>({ queryKey: [`/api/properties/${id}`] });
  const workspace = useQuery<SceneWorkspace>({ queryKey: [endpoint], enabled: !publishedView });
  const published = useQuery<SceneManifest>({ queryKey: [endpoint + "/manifest"], enabled: publishedView, staleTime: 0 });
  const result = publishedView ? published : workspace;
  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: [endpoint] }),
      client.invalidateQueries({ queryKey: [endpoint + "/manifest"] }),
    ]);
  }

  return (
    <PortalLayout>
        <main className="min-w-0 flex-1 overflow-y-auto bg-background p-4 sm:p-6">
          <div className="mx-auto max-w-7xl space-y-5">
            <header>
              <Link href={publishedView ? `/properties/${id}/scene` : `/properties/${id}`}
                className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
                <ArrowLeft className="size-4" /> {publishedView ? "Scene Studio" : property.data?.name ?? "Property"}
              </Link>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight">
                {publishedView ? published.data?.title ?? "Published scene" : "Scene Studio"}
              </h1>
              {!publishedView && <p className="mt-1 text-sm text-muted-foreground">Prepare and publish an immersive scene for this property.</p>}
            </header>
            {result.isLoading && <p role="status">Loading scene…</p>}
            {result.isError && <p role="alert" className="text-destructive">{message(result.error)}</p>}
            {publishedView && published.data && (
              <Card>
                <CardContent className="space-y-4 p-4">
                  <SceneCanvas key={published.data.model.sha256} url={published.data.model.url}
                    viewpoint={published.data.viewpoint} hotspots={published.data.hotspots} />
                  {published.data.hotspots.length > 0 && (
                    <ul aria-label="Scene hotspots" className="flex flex-wrap gap-2">
                      {published.data.hotspots.map((item, index) => <li key={index}><Badge variant="outline">{item.label}</Badge></li>)}
                    </ul>
                  )}
                </CardContent>
              </Card>
            )}
            {!publishedView && property.data && workspace.data &&
              <Workspace key={id} property={property.data} endpoint={endpoint} data={workspace.data} refresh={refresh} />}
          </div>
      </main>
    </PortalLayout>
  );
}
