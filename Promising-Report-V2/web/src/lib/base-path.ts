// Env-gated base path so this app can be served under a sub-path (e.g. /promising)
// behind the suite gateway, while remaining 100% unchanged when run standalone.
//
// NEXT_PUBLIC_BASE_PATH defaults to '' -> withBasePath() is a no-op and every
// URL stays root-relative exactly as before.
//
// Next.js `basePath` auto-prefixes <Link>, router navigation and framework
// assets, but it does NOT prefix hand-built strings such as fetch('/api/...')
// or `<img src="/api/...">`. Wrap those with withBasePath().

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

export function withBasePath(path: string): string {
  if (!BASE_PATH) return path;
  if (!path.startsWith("/")) return path; // relative / external -> leave alone
  if (path === BASE_PATH || path.startsWith(`${BASE_PATH}/`)) return path; // already prefixed
  return BASE_PATH + path;
}
