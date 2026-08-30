import { NextResponse } from "next/server";

import { app } from "@/lib/app-config";
import { readDatabaseStatusSafe } from "@/lib/db/health";

export const dynamic = "force-dynamic";

/**
 * Liveness and readiness probe. Reports honestly: a database failure
 * degrades the response to 503 rather than reporting a false OK.
 */
export function GET() {
  const database = readDatabaseStatusSafe();

  return NextResponse.json(
    {
      status: database.ok ? "ok" : "degraded",
      service: app.name,
      version: app.version,
      time: new Date().toISOString(),
      checks: { database },
    },
    { status: database.ok ? 200 : 503 },
  );
}
