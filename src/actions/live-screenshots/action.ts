"use server";

import { isLiveShotId } from "@/lib/liveScreenshots";
import type {
  LiveShotAvailability,
  LiveShotRequest,
} from "@/types/liveScreenshot";
import type { IResponse } from "@/types/type";
import { baseApi } from "../baseApi";

const BASE = "/live-screenshots";

/** Whether the member can be asked for a picture now, for the page's first render. */
export const getLiveScreenshotAvailability = async (
  user_id: number,
): Promise<IResponse<LiveShotAvailability>> => {
  return await baseApi(`${BASE}/availability`, { query: { user_id } });
};

/**
 * Asks the member's desktop app for a picture. While one is still open for
 * the member, the API answers with that one. No tag: nothing on the page
 * changes until the picture is there (LiveScreenshotButton refreshes then).
 */
export const requestLiveScreenshot = async (
  user_id: number,
): Promise<IResponse<LiveShotRequest>> => {
  return await baseApi(BASE, { method: "POST", body: { user_id } });
};

/**
 * Removes live screenshots, one request each. In one action, so the day they
 * were shown in renders again once, without them. Stops at the first refusal:
 * the rest would be refused for the same reason.
 */
export const deleteLiveScreenshots = async (
  ids: number[],
): Promise<IResponse<{ id: number }>> => {
  let answer = {
    success: false,
    statusCode: 404,
    message: "Live screenshot not found",
  } as IResponse<{ id: number }>;
  if (!Array.isArray(ids) || !ids.every(isLiveShotId)) return answer;

  for (const id of ids) {
    answer = await baseApi(`${BASE}/${id}`, {
      method: "DELETE",
      tag: "screenshots",
    });
    if (!answer?.success) break;
  }
  return answer;
};
