import { presence } from "@/lib/presence/handlers.ts";

/** Visitor presence: see docs/visitor-presence.md. Never cached. */
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const GET = (request: Request) => presence(request);
export const POST = (request: Request) => presence(request);
