import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "@supabase/supabase-js";
import { History } from "lucide-react";
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const db =
  url &&
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) &&
  key?.startsWith("sb_publishable_")
    ? createClient(url, key)
    : null;
type Snapshot = { id: string; created_at: string; brief: string };
type Props = { brief: string };
const style = "min-w-0 flex-1 rounded-md border px-3 py-2 text-sm";
const cacheKey = "arre.local.studies.v1";
function Drafts({ brief }: Props) {
  const [error, fail] = useState(false);
  const [versions, set] = useState<Snapshot[]>(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(cacheKey) ?? "[]");
      return Array.isArray(parsed) &&
        parsed.every(
          (x) =>
            typeof x?.brief === "string" &&
            typeof x.id === "string" &&
            typeof x.created_at === "string",
        )
        ? parsed
        : [];
    } catch {
      return [];
    }
  });
  function persist(next: Snapshot[]) {
    try {
      localStorage.setItem(cacheKey, JSON.stringify(next));
      set(next);
      fail(false);
    } catch {
      fail(true);
    }
  }
  return (
    <>
      <p className="my-3 text-sm text-muted-foreground">
        This browser only · Saves figures, checklist and notes on this device.
        Anyone using this browser profile can read them. Use sample data. Team
        sync requires a configured Supabase project.
      </p>
      <Button
        disabled={!brief}
        onClick={() =>
          persist([
            {
              id: crypto.randomUUID(),
              created_at: new Date().toISOString(),
              brief,
            },
            ...versions,
          ])
        }
      >
        Save local version
      </Button>
      {error && (
        <p role="alert">
          Browser storage unavailable. Print the brief to retain a copy.
        </p>
      )}
      {versions.map((v) => (
        <details className="mt-3 border-t pt-3" key={v.id}>
          <summary className="cursor-pointer text-sm font-semibold">
            {v.brief.split("\n")[0]} · {new Date(v.created_at).toLocaleString()}
          </summary>
          <p className="my-3 whitespace-pre-wrap break-words text-sm">
            {v.brief}
          </p>
          <Button
            variant="outline"
            onClick={() => {
              if (confirm("Remove this local version?"))
                persist(versions.filter((x) => x.id !== v.id));
            }}
          >
            Remove local version
          </Button>
        </details>
      ))}
    </>
  );
}
function Cloud({ brief, user }: { brief: string; user: string }) {
  const [rooms, setRooms] = useState<
    { id: string; name: string; owner_id: string }[]
  >([]);
  const [id, select] = useState("");
  const [versions, set] = useState<Snapshot[]>([]);
  const [reviewers, members] = useState<string[]>([]);
  const [comments, thread] = useState<
    { version_id: string; body: string; id: string; author_id: string }[]
  >([]);
  const [message, status] = useState("");
  const [reload, refresh] = useState(0);
  const owner = rooms.some((r) => r.id === id && r.owner_id === user);
  useEffect(() => {
    let live = true;
    async function load() {
      const { data: list, error } = await db!
        .from("arre_rooms")
        .select("id,name,owner_id")
        .order("name");
      if (!live) return;
      if (error || !list) throw Error();
      setRooms(list);
      if (!list.some((r) => r.id === id)) {
        select(list[0]?.id ?? "");
        return;
      }
      const [v, m] = await Promise.all([
        db!
          .from("arre_versions")
          .select("id,created_at,brief")
          .eq("room_id", id)
          .order("created_at", { ascending: false })
          .limit(30),
        db!.from("arre_reviewers").select("reviewer_id").eq("room_id", id),
      ]);
      if (!v.data || !m.data) throw Error();
      const c = v.data.length
        ? await db!
            .from("arre_comments")
            .select("version_id,author_id,id,body")
            .in(
              "version_id",
              v.data.map((x) => x.id),
            )
            .order("created_at")
        : { data: [] };
      if (!c.data) throw Error();
      if (live) {
        set(v.data);
        members(m.data.map((x) => x.reviewer_id));
        thread(c.data);
      }
    }
    set([]);
    members([]);
    thread([]);
    load().catch(() => {
      if (live) {
        setRooms([]);
        status("Cannot read rooms. Check access and database configuration.");
      }
    });
    return () => {
      live = false;
    };
  }, [id, reload]);
  async function write(op: PromiseLike<{ error: unknown }>) {
    const { error } = await op;
    status(error ? "Update failed. Check permissions and input." : "Updated.");
    refresh((x) => x + 1);
  }
  function entry(
    label: string,
    submit: (value: string) => void,
    maxLength: number,
  ) {
    return (
      <form
        className="my-3 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const v = String(new FormData(e.currentTarget).get("value")).trim();
          if (v) submit(v);
        }}
      >
        <input
          className={style}
          aria-label={label}
          name="value"
          maxLength={maxLength}
          placeholder={label}
          required
        />
        <Button>{label}</Button>
      </form>
    );
  }
  return (
    <>
      <p className="mt-3 break-all text-xs">Your reviewer ID · {user}</p>
      {entry(
        "Create room",
        (name) => void write(db!.from("arre_rooms").insert({ name })),
        100,
      )}
      <div className="flex flex-wrap gap-2">
        <select
          aria-label="Room"
          className={style}
          value={id}
          onChange={(e) => select(e.target.value)}
        >
          {rooms.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <Button variant="outline" onClick={() => refresh((n) => n + 1)}>
          Refresh
        </Button>
      </div>
      {owner && (
        <>
          {entry(
            "Add reviewer by ID",
            (reviewer_id) =>
              void write(
                db!.from("arre_reviewers").insert({ reviewer_id, room_id: id }),
              ),
            36,
          )}
          {reviewers.map((r) => (
            <p key={r} className="break-all text-sm">
              {r}{" "}
              <Button
                variant="ghost"
                onClick={() =>
                  void write(
                    db!
                      .from("arre_reviewers")
                      .delete()
                      .eq("room_id", id)
                      .eq("reviewer_id", r),
                  )
                }
              >
                Revoke
              </Button>
            </p>
          ))}
          <p className="my-3 text-sm">
            Room members can read saved figures, checklist and notes.
          </p>
          <Button
            disabled={!brief}
            onClick={() =>
              void write(
                db!.from("arre_versions").insert({ room_id: id, brief }),
              )
            }
          >
            Save shared version
          </Button>
        </>
      )}
      <p role="status" className="text-sm">
        {message}
      </p>
      {versions.map((v) => (
        <details key={v.id} className="my-4 border-t pt-3">
          <summary className="cursor-pointer font-semibold">
            {v.brief.split("\n")[0]} · {new Date(v.created_at).toLocaleString()}
          </summary>
          <p className="my-3 whitespace-pre-wrap break-words text-sm">
            {v.brief}
          </p>
          {comments
            .filter((c) => c.version_id === v.id)
            .map((c) => (
              <p
                key={c.id}
                className="my-2 break-words rounded bg-neutral-100 p-3 text-sm"
              >
                {c.author_id === user ? "You" : c.author_id.slice(0, 8)} ·{" "}
                {c.body}
              </p>
            ))}
          {entry(
            "Add comment",
            (body) =>
              void write(
                db!.from("arre_comments").insert({ version_id: v.id, body }),
              ),
            1200,
          )}
        </details>
      ))}
    </>
  );
}
export default function Room({ brief }: Props) {
  const [user, identify] = useState("");
  const [notice, tell] = useState("");
  useEffect(() => {
    const listener = db?.auth.onAuthStateChange((_, session) =>
      identify(session?.user.id ?? ""),
    );
    return () => listener?.data.subscription.unsubscribe();
  }, []);
  return (
    <section className="mt-5 rounded-xl border p-5 print:hidden">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <History className="text-primary" />
        Review versions
      </h2>
      {!db ? (
        <Drafts brief={brief} />
      ) : user ? (
        <>
          <Button variant="outline" onClick={() => db.auth.signOut()}>
            Sign out
          </Button>
          <Cloud key={user} user={user} brief={brief} />
        </>
      ) : (
        <form
          className="my-3 flex flex-wrap gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const email = String(new FormData(e.currentTarget).get("email"));
            const { error } = await db.auth.signInWithOtp({
              email,
              options: { emailRedirectTo: location.origin + "/scenarios" },
            });
            tell(
              error
                ? "Sign-in request failed."
                : "Check your inbox for the sign-in link.",
            );
          }}
        >
          <input
            className={style}
            aria-label="Work email"
            placeholder="Work email"
            type="email"
            name="email"
            required
          />
          <Button>Send sign-in link</Button>
          <p role="status">{notice}</p>
        </form>
      )}
    </section>
  );
}
