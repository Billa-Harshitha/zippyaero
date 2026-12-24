import { NextResponse } from "next/server";
import { getServiceHealth } from "@/lib/server/readiness";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  // Liveness is always process-only. Explicit readiness probes check only
  // read-only catalog availability, rate-cached per process; never mutate data.
  const probe = new URL(request.url).searchParams.get("check") === "readiness";
  const health = await getServiceHealth(probe);
  return NextResponse.json(health, {
    status: probe && health.readiness.status !== "ready" ? 503 : 200,
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}
