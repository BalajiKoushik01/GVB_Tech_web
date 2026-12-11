import type { NextRequest } from "next/server";
import { authorizeWebsiteAdmin, CANONICAL_ORIGIN, PRIVATE_HEADERS } from "@/lib/website-admin-auth";
import { renderAdminWorkspace } from "@/lib/website-dashboard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (request.nextUrl.origin !== CANONICAL_ORIGIN) {
    return new Response(null, { status: 308, headers: { ...PRIVATE_HEADERS, Location: CANONICAL_ORIGIN + "/admin/workspace" } });
  }

  const authorization = await authorizeWebsiteAdmin(request);
  if (authorization === "unauthorized") {
    return new Response(null, { status: 303, headers: { ...PRIVATE_HEADERS, Location: "/admin" } });
  }
  const available = authorization === "ok";
  return new Response(renderAdminWorkspace(available), {
    status: available ? 200 : 503,
    headers: { ...PRIVATE_HEADERS, "Content-Type": "text/html; charset=utf-8" },
  });
}
