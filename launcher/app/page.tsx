import { APPS } from "@/lib/apps";
import { getStatuses } from "@/lib/status";
import Dashboard from "./components/Dashboard";
import OpenAiKeyCard from "./components/OpenAiKeyCard";

// The proxy/health targets are read at request time, so render dynamically.
export const dynamic = "force-dynamic";

export default async function Home() {
  // Pass only browser-safe fields to the client component.
  const apps = APPS.map((a) => ({
    key: a.key,
    name: a.name,
    description: a.description,
    accent: a.accent,
    href: a.href,
    external: a.mode === "link",
  }));

  // Compute status on the server so the cards render with real state on first
  // paint — they never start on "checking…", even from the bfcache.
  const statusList = await getStatuses();
  const initialStatus: Record<string, "up" | "down"> = {};
  for (const s of statusList) initialStatus[s.key] = s.status;

  return (
    <main className="wrap">
      <header className="hero">
        <p className="eyebrow">NextBigGames</p>
        <h1>Report &amp; Market-Radar Suite</h1>
        <p>
          One home for every app. Pick a tool below — it opens in place through
          the gateway, with live status so you know what&apos;s running.
        </p>
      </header>

      <Dashboard apps={apps} initialStatus={initialStatus} />

      <OpenAiKeyCard />

      <p className="footer-note">
        Not all green? Start the whole suite with{" "}
        <code>./start-all.sh</code> from the project root.
      </p>
    </main>
  );
}
