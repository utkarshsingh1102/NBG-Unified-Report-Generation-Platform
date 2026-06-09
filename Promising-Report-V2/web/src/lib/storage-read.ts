import fs from 'node:fs';
import path from 'node:path';

/**
 * Read a stored file by its recorded `storage_path`, falling back to the
 * canonical directory if that absolute path is stale.
 *
 * Storage paths are persisted as absolute paths at write time. If the project
 * folder is later moved or renamed (e.g. `…/NextBigGames/…` → `…/NBG/…`), every
 * baked-in path breaks even though the bytes still exist under the new location.
 * Files are always named `{id}{ext}` inside a single canonical dir, so the
 * basename resolves regardless of the parent prefix.
 *
 * Returns the bytes, or null if the file can't be found either way.
 */
export async function readStoredFile(
  storagePath: string,
  canonicalDir: string,
): Promise<Buffer | null> {
  try {
    return await fs.promises.readFile(storagePath);
  } catch {
    const fallback = path.join(canonicalDir, path.basename(storagePath));
    if (fallback === storagePath) return null;
    try {
      return await fs.promises.readFile(fallback);
    } catch {
      return null;
    }
  }
}
