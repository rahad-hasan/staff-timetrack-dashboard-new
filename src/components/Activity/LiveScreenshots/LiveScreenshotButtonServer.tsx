import { getLiveScreenshotAvailability } from "@/actions/live-screenshots/action";
import { resolveViewFilters } from "@/components/TimeSheets/viewFilters";
import { isLiveShotId } from "@/lib/liveScreenshots";
import { hasRole, LIVE_SCREENSHOT_ROLES } from "@/lib/roles";
import type { ISearchParamsProps } from "@/types/type";
import LiveScreenshotButton from "./LiveScreenshotButton";

/**
 * Decides whether the screenshots page has a "Live screenshot" button for the
 * member it shows, and hands the button its first read.
 *
 * Nothing is rendered, and nothing runs in the browser, for a viewer who may
 * not ask (an employee), a company whose plan leaves the feature out, or a
 * member the viewer may not see: the API refuses all three. Otherwise the
 * button itself appears only while the member's timer runs (see
 * LiveScreenshotButton, which keeps this read current).
 *
 * Render it under a Suspense boundary of its own with no fallback: the
 * page's header does not wait for it.
 */
const LiveScreenshotButtonServer = async ({
  searchParams,
}: ISearchParamsProps) => {
  const { user, userId, zone } = await resolveViewFilters(await searchParams);
  if (!hasRole(LIVE_SCREENSHOT_ROLES, user?.role)) return null;

  const memberId = Number(userId);
  if (!isLiveShotId(memberId)) return null;

  const res = await getLiveScreenshotAvailability(memberId);
  // A refusal is final for this render. A read that failed is not: the button
  // reads again at once.
  if (res?.success === false && res.statusCode < 500) return null;

  return (
    // A button per member: a request for one is not followed, nor its picture
    // opened, on the page of another.
    <LiveScreenshotButton
      key={memberId}
      userId={memberId}
      seed={res?.success ? (res.data ?? null) : null}
      zone={zone}
    />
  );
};

export default LiveScreenshotButtonServer;
