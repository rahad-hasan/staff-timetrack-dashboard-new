import type { LiveShotFailReason } from "@/types/liveScreenshot";

/**
 * Realtime events of the app's socket (the API's `constants/index.ts`).
 * ACTIVE_USERS: the company's members whose timer runs, id -> desktop version,
 * sent to every signed-in page whenever one starts or stops.
 * ANSWERED: the desktop app has answered the request `{ id }` this user made.
 */
export const LIVE_SHOT_EVENTS = {
  ACTIVE_USERS: "active-users",
  ANSWERED: "live-screenshot-answered",
} as const;

export const LIVE_SHOT_FAIL_REASONS: Record<LiveShotFailReason, string> = {
  paused: "The timer was paused or the screen was locked",
  idle: "The member was away from the computer",
  stopped: "The timer was stopped before the picture was taken",
  capture_failed: "The computer did not allow a screen capture",
  upload_failed: "The picture could not be uploaded",
  no_answer: "The desktop app did not answer within a minute",
};

/** An id as it goes into an API path or query: only a positive integer may. */
export const isLiveShotId = (id: unknown): id is number =>
  typeof id === "number" && Number.isSafeInteger(id) && id > 0;
