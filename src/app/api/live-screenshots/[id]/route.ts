import { liveJson, liveJsonResponse } from "@/lib/server/liveJson";
import { isLiveShotId } from "@/lib/liveScreenshots";

export const dynamic = "force-dynamic";

/**
 * `GET /api/live-screenshots/:id?timezone=` → one live screenshot request
 * (`GET /live-screenshots/:id`), with its picture once the member's desktop
 * app has taken it. Read every second or two by the button that asked, until
 * it is answered: a route handler rather than a server action (see liveJson).
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  // It goes into the API's path.
  if (!/^\d{1,10}$/.test(id) || !isLiveShotId(Number(id))) {
    // baseApi's envelope for the API's own 404.
    const envelope = {
      success: false,
      statusCode: 404,
      message: "Live screenshot not found",
    };
    return liveJsonResponse(envelope);
  }
  return liveJson(`/live-screenshots/${id}`, {
    timezone: new URL(request.url).searchParams.get("timezone"),
  });
}
