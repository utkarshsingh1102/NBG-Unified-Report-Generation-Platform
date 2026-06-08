"use client";

import { useEffect, useState } from "react";

type CardApp = {
  key: string;
  name: string;
  description: string;
  accent: string;
  href: string;
  external: boolean;
};

type Status = "up" | "down" | "unknown";

export default function Dashboard({
  apps,
  initialStatus = {},
}: {
  apps: CardApp[];
  initialStatus?: Record<string, Status>;
}) {
  const [status, setStatus] = useState<Record<string, Status>>(initialStatus);

  useEffect(() => {
    let alive = true;

    const poll = async () => {
      try {
        const res = await fetch("/api/status", { cache: "no-store" });
        const data: { key: string; status: Status }[] = await res.json();
        if (!alive) return;
        const next: Record<string, Status> = {};
        for (const row of data) next[row.key] = row.status;
        setStatus(next);
      } catch {
        /* keep last known status on transient errors */
      }
    };

    poll();
    const id = setInterval(poll, 5000);

    // When the page is restored from the back/forward cache (returning from one
    // of the apps) the effect doesn't re-run and timers are frozen, leaving the
    // cards stuck on "checking…". Re-poll on bfcache restore and when the tab
    // becomes visible again.
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) poll();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") poll();
    };
    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      alive = false;
      clearInterval(id);
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return (
    <div className="grid">
      {apps.map((app) => {
        const st = status[app.key] ?? "unknown";
        const label =
          st === "up" ? "running" : st === "down" ? "stopped" : "checking…";
        return (
          <a
            key={app.key}
            className={`card${st === "down" ? " is-down" : ""}`}
            href={app.href}
            style={{ ["--accent" as string]: app.accent }}
          >
            <div className="card-head">
              <span className="card-name">{app.name}</span>
              <span className={`status ${st}`}>
                <span className={`dot ${st}`} />
                {label}
              </span>
            </div>
            <p className="card-desc">{app.description}</p>
            <div className="card-foot">
              <span>{app.external ? "Runs on its own port" : "Open in suite"}</span>
              <span className="go">Open →</span>
            </div>
          </a>
        );
      })}
    </div>
  );
}
