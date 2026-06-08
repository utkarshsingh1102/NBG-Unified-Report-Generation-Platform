import { APPS } from "@/lib/apps";

export type Status = "up" | "down";

async function ping(url: string): Promise<Status> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 1500);
  try {
    const res = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
    // Any HTTP response (even 4xx) means the server is listening.
    return res.status < 500 ? "up" : "down";
  } catch {
    return "down";
  } finally {
    clearTimeout(timer);
  }
}

// Ping every app in parallel. Used by the /api/status route (client polling)
// AND the home page server component (initial render), so the cards never start
// in a "checking…" state — even when restored from the back/forward cache.
export async function getStatuses(): Promise<{ key: string; status: Status }[]> {
  const results = await Promise.allSettled(
    APPS.map(async (a) => ({ key: a.key, status: await ping(a.healthUrl) }))
  );
  return results.map((r, i) =>
    r.status === "fulfilled"
      ? r.value
      : { key: APPS[i].key, status: "down" as const }
  );
}
