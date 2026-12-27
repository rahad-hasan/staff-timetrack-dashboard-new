import { liveJson } from "@/lib/server/liveJson";

export const dynamic = "force-dynamic";

/**
 * `GET /api/zapier/keys?include_revoked=true` → the viewer's Zapier
 * connections
 * (`GET /zapier/keys`): an admin gets every one of the company, any other
 * role only their own, newest first (zapier spec §2.2). Read by the Zapier
 * panels when they mount, so a route handler rather than a server action (see
 * liveJson). Only the one known flag is relayed.
 */
export async function GET(request: Request) {
  const includeRevoked =
    new URL(request.url).searchParams.get("include_revoked") === "true";
  return liveJson("/zapier/keys", {
    include_revoked: includeRevoked ? "true" : undefined,
  });
}
