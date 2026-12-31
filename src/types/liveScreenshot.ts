import type { TTimelineDetail } from "./type";

/** Why no picture came: the desktop app's own answer, or "no_answer" when it gave none in time. */
export type LiveShotFailReason =
  | "paused"
  | "idle"
  | "stopped"
  | "capture_failed"
  | "upload_failed"
  | "no_answer";

/** Whether a member's desktop app can be asked for a picture right now. */
export interface LiveShotAvailability {
  /** Their timer is running. */
  tracking: boolean;
  /** False while their desktop app is too old to answer. */
  supported: boolean;
  /** Live screenshots of them the plan still allows today; null: no limit. */
  remaining: number | null;
}

/**
 * One live screenshot: asked for on the screenshots page, answered by the
 * member's desktop app. Once it is taken, `screenshot` is the picture as the
 * day's timeline holds it, among that day's other screenshots.
 */
export interface LiveShotRequest {
  id: number;
  user_id: number;
  status: "pending" | "completed" | "failed";
  fail_reason: LiveShotFailReason | null;
  screenshot: TTimelineDetail | null;
}
