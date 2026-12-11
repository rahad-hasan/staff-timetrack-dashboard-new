import { liveJson, liveJsonResponse } from "@/lib/server/liveJson";

export const dynamic = "force-dynamic";

/** The lists the API has under `/auth/employees/:id/`. */
const LISTS = new Set(["projects", "pending-tasks"]);

/**
 * `GET /api/members/:id/projects?page=` and `GET /api/members/:id/pending-tasks?page=`
 * → `{ data, meta }`, the lists behind the two counts on the member details
 * page. Read by MemberWorkDialog when a count is clicked, never with the page.
 *
 * A route handler rather than a server action, as for every client-side read
 * (see liveJson). Answers 401 when the session is gone.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; list: string }> },
) {
  const { id, list } = await params;
  // Both become part of the API's path: nothing but a number and a known list
  // gets through, so a crafted URL cannot reach another endpoint.
  if (!/^\d+$/.test(id) || !LISTS.has(list)) {
    return liveJsonResponse({ success: false, statusCode: 404 });
  }

  const page = new URL(request.url).searchParams.get("page");
  return liveJson(`/auth/employees/${id}/${list}`, { page });
}
