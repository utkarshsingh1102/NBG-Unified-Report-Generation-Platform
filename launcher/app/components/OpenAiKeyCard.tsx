"use client";

import { useEffect, useState } from "react";

// The Report Generator (Promising) owns the key; it's served under /promising
// on the gateway, so we read/write it through that proxied path.
const ENDPOINT = "/promising/api/settings/openai-key";

type Status =
  | { state: "loading" }
  | { state: "down" }
  | { state: "ready"; configured: boolean; masked?: string; source?: string };

export default function OpenAiKeyCard() {
  const [status, setStatus] = useState<Status>({ state: "loading" });
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function refresh() {
    try {
      const res = await fetch(ENDPOINT, { cache: "no-store" });
      if (!res.ok) {
        setStatus({ state: "down" });
        return;
      }
      const data = await res.json();
      setStatus({
        state: "ready",
        configured: !!data.configured,
        masked: data.masked,
        source: data.source,
      });
    } catch {
      setStatus({ state: "down" });
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function save() {
    const key = value.trim();
    if (!key) {
      setMsg("Paste a key first.");
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg(data.error || `Failed (HTTP ${res.status}).`);
        return;
      }
      setValue("");
      setMsg("Saved. The report auto-format will use this key.");
      setStatus({ state: "ready", configured: true, masked: data.masked, source: data.source });
    } catch {
      setMsg("Couldn't reach the Report Generator — is it running?");
    } finally {
      setBusy(false);
    }
  }

  async function clear() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(ENDPOINT, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      setStatus({
        state: "ready",
        configured: !!data.configured,
        masked: data.masked,
        source: data.source,
      });
      setMsg(data.configured ? "Stored key removed — now using the env key." : "Key removed.");
    } catch {
      setMsg("Couldn't reach the Report Generator.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="settings">
      <div className="settings-head">
        <h2>OpenAI API key</h2>
        <StatusPill status={status} />
      </div>
      <p className="settings-desc">
        Used by the Report Generator to auto-format pasted content into the required
        report layout. Stored on the server (not committed); only a masked version is
        shown here.
      </p>

      {status.state === "down" ? (
        <p className="settings-warn">
          The Report Generator isn&apos;t running, so the key can&apos;t be saved yet. Start the
          suite (<code>./start-all.sh</code>) and reload.
        </p>
      ) : (
        <>
          <div className="settings-row">
            <input
              type="password"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={
                status.state === "ready" && status.configured
                  ? `Current: ${status.masked ?? "set"} — paste a new key to replace`
                  : "sk-…"
              }
              autoComplete="off"
              spellCheck={false}
              onKeyDown={(e) => {
                if (e.key === "Enter") save();
              }}
            />
            <button onClick={save} disabled={busy} className="btn-primary">
              {busy ? "Saving…" : "Save"}
            </button>
            {status.state === "ready" && status.configured && status.source === "stored" ? (
              <button onClick={clear} disabled={busy} className="btn-ghost">
                Remove
              </button>
            ) : null}
          </div>
          {msg ? <p className="settings-msg">{msg}</p> : null}
        </>
      )}
    </section>
  );
}

function StatusPill({ status }: { status: Status }) {
  if (status.state === "loading") return <span className="pill pill-dim">checking…</span>;
  if (status.state === "down") return <span className="pill pill-down">app offline</span>;
  if (!status.configured) return <span className="pill pill-down">not set</span>;
  return (
    <span className="pill pill-up">
      configured{status.source === "env" ? " (env)" : ""}
    </span>
  );
}
