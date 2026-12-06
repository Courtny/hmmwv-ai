import { weekly } from "@/lib/presence/handlers.ts";

/** Rebuilds the 7-day visit summary. Owner only: Authorization: Bearer $CRON_SECRET. */
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const GET = (request: Request) => weekly(request);
