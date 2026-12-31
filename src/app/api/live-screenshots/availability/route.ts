import { liveJson } from "@/lib/server/liveJson";

export const dynamic = "force-dynamic";

/**
 * `GET /api/live-screenshots/availability?user_id=` → whether that member's
 * desktop app can be asked for a picture now (`GET /live-screenshots/availability`).
 * Read on a timer by the screenshots page's button, so a route handler rather
 * than a server action (see liveJson).
 */
export async function GET(request: Request) {
  return liveJson("/live-screenshots/availability", {
    user_id: new URL(request.url).searchParams.get("user_id"),
  });
}
