import { liveJson } from "@/lib/server/liveJson";

export const dynamic = "force-dynamic";

/** A whole number within [min, max], or `fallback` when the param is absent or not one. */
const intParam = (
  value: string | null,
  min: number,
  max: number,
  fallback: number,
) => {
  const parsed = Number(value);
  return value !== null && Number.isSafeInteger(parsed)
    ? Math.min(max, Math.max(min, parsed))
    : fallback;
};

/**
 * `GET /api/zapier/subscriptions?include_ended=true&page=&limit=` → the
 * connected zaps (`GET /zapier/subscriptions`, zapier spec §2.6): the
 * company's for an admin, the viewer's own otherwise. A route handler because
 * the table reads on mount (see liveJson). Paging is clamped to the API's
 * bounds here, so a hand-made URL cannot turn into its 400.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  return liveJson("/zapier/subscriptions", {
    include_ended: params.get("include_ended") === "true" ? "true" : undefined,
    page: intParam(params.get("page"), 1, 10_000, 1),
    limit: intParam(params.get("limit"), 1, 100, 20),
  });
}
