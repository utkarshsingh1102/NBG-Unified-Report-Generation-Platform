import type { NextConfig } from "next";

// Env-gated sub-path support. Empty by default -> standalone behaviour is
// unchanged. The suite gateway sets NEXT_PUBLIC_BASE_PATH=/promising so Next
// emits /promising/_next/* assets and routes <Link>/router under the prefix.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  basePath: basePath || undefined,
  assetPrefix: basePath || undefined,
};

export default nextConfig;
