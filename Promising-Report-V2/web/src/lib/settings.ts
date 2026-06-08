import { db } from './db';

/**
 * Tiny key/value settings backed by the existing `app_meta` table. Used to
 * persist runtime config (e.g. the OpenAI API key pasted in the UI) so it
 * survives restarts without needing an env var.
 */
export function getSetting(key: string): string | null {
  const row = db()
    .prepare(`SELECT value FROM app_meta WHERE key = ?`)
    .get(key) as { value: string } | undefined;
  return row?.value ?? null;
}

export function setSetting(key: string, value: string): void {
  db()
    .prepare(
      `INSERT INTO app_meta (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    )
    .run(key, value);
}

export function deleteSetting(key: string): void {
  db().prepare(`DELETE FROM app_meta WHERE key = ?`).run(key);
}

const OPENAI_KEY = 'openai_api_key';

/** The active OpenAI key: stored (UI-pasted) value first, then env fallback. */
export function getOpenAiKey(): string | null {
  const stored = getSetting(OPENAI_KEY);
  if (stored && stored.trim()) return stored.trim();
  const env = process.env.OPENAI_API_KEY;
  return env && env.trim() ? env.trim() : null;
}

export function setOpenAiKey(value: string): void {
  setSetting(OPENAI_KEY, value.trim());
}

export function clearOpenAiKey(): void {
  deleteSetting(OPENAI_KEY);
}

/** Mask a key for display: keep the prefix and last 4 chars. */
export function maskKey(value: string): string {
  const v = value.trim();
  if (v.length <= 10) return 'sk-…';
  return `${v.slice(0, 5)}…${v.slice(-4)}`;
}

export const OPENAI_KEY_NAME = OPENAI_KEY;
