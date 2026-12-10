import type { IncomingMessage, ServerResponse } from "node:http";

const readable = /^\/(?:stats|properties(?:\/\d+(?:\/scene(?:\/manifest)?)?)?|projects(?:\/\d+)?|models(?:\/\d+)?|team-members|timeline-events|leads(?:\/\d+)?|deals|offers|documents|open-house-sessions(?:\/\d+)?|subscription|calendar-events|tour-annotations)$/;
// Public deployment identifiers. Google IAM authorizes only the dedicated review project.
const defaultOrigin = "https://arre-staging-5wgaasavnq-ue.a.run.app";
const defaultAudience = "//iam.googleapis.com/projects/782315468651/locations/global/workloadIdentityPools/arre-vercel-review/providers/vercel";
const defaultInvoker = "arre-vercel-review@arre-blast-517222-n6.iam.gserviceaccount.com";
const queryKeys = ["propertyId", "projectId", "limit"];

async function exchange(
  audience: string,
  account: string,
  vercelToken: string,
  serviceOrigin: string,
) {
  const response = await fetch("https://sts.googleapis.com/v1/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      audience,
      grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
      requested_token_type: "urn:ietf:params:oauth:token-type:access_token",
      subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
      subject_token: vercelToken,
      scope: "https://www.googleapis.com/auth/cloud-platform",
    }),
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error("Workload identity exchange failed");
  const { access_token } = await response.json() as { access_token?: string };
  if (!access_token) throw new Error("Missing federated token");

  const identity = await fetch(
    `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${encodeURIComponent(account)}:generateIdToken`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ audience: serviceOrigin, includeEmail: true }),
      signal: AbortSignal.timeout(8_000),
    },
  );
  if (!identity.ok) throw new Error("Cloud Run identity token request failed");
  const { token } = await identity.json() as { token?: string };
  if (!token) throw new Error("Missing Cloud Run identity token");
  return token;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("X-Content-Type-Options", "nosniff");
  function end(status: number, message: string) {
    res.statusCode = status;
    res.end(JSON.stringify({ message }));
  }

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return end(405, "Vercel staging review is read-only.");
  }

  const requestUrl = new URL(req.url ?? "/", "http://vercel.local");
  const direct = requestUrl.pathname.replace(/^\/api(?=\/)/, "");
  const route = direct === "/staging-proxy"
    ? "/" + (requestUrl.searchParams.get("__arre_route") ?? "")
    : direct;
  if (!readable.test(route)) return end(404, "Unavailable in Vercel review.");

  const origin = process.env.ARRE_REVIEW_API_ORIGIN ?? defaultOrigin;
  const audience = process.env.ARRE_REVIEW_WIF_AUDIENCE ?? defaultAudience;
  const account = process.env.ARRE_REVIEW_INVOKER ?? defaultInvoker;
  const token = req.headers["x-vercel-oidc-token"];
  if (!/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.run\.app$/.test(origin)
      || typeof token !== "string" || !token) {
    return end(503, "The private staging API connection is unconfigured.");
  }

  try {
    const upstreamUrl = new URL("/api" + route, origin);
    for (const key of queryKeys) {
      const value = requestUrl.searchParams.get(key);
      if (value && /^\d{1,9}$/.test(value)) upstreamUrl.searchParams.set(key, value);
    }
    const id = await exchange(audience, account, token, origin);
    const upstream = await fetch(upstreamUrl, {
      headers: { Authorization: `Bearer ${id}`, Accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(25_000),
    });
    if (!upstream.headers.get("content-type")?.includes("application/json")) {
      return end(502, "The private staging API could not serve the request.");
    }
    res.statusCode = upstream.status;
    res.end(await upstream.text());
  } catch (error) {
    console.error("ARRE private staging proxy failed:", error instanceof Error ? error.message : "request error");
    return end(502, "The private staging API connection failed.");
  }
}
