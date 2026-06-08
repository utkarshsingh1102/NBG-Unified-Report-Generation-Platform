import { getStatuses } from "@/lib/status";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const payload = await getStatuses();
  return Response.json(payload, {
    headers: { "Cache-Control": "no-store" },
  });
}
