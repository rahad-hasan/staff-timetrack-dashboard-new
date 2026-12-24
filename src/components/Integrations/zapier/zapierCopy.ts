import type { IBillingStatus } from "@/types/billing";
import type { ZapierEndReason, ZapierRevokeReason } from "@/types/zapier";

/** The API's cap (zapier spec §2.1): more active keys per member is a 400. */
export const MAX_ACTIVE_KEYS = 10;

export const LABEL_MAX = 60;

/**
 * The Zapier app's invite or public URL, once it exists (spec §3.1). Unset,
 * or anything that is not an https zapier.com address, renders no link.
 */
const configuredAppUrl = process.env.NEXT_PUBLIC_ZAPIER_APP_URL ?? "";
export const ZAPIER_APP_URL =
    /^https:\/\/([a-z0-9-]+\.)*zapier\.com\//i.test(configuredAppUrl)
        ? configuredAppUrl
        : null;

export const BILLING_PATH = "/settings/billing";

/** Instant-trigger events (§2.6) as Zapier lists them. */
export const EVENT_LABELS: Record<string, string> = {
    "leave.requested": "New Leave Request",
    "leave.decided": "Leave Approved or Rejected",
    "project.created": "New Project",
    "task.created": "New Task",
    "task.status_changed": "Task Status Changed",
    "payroll.generated": "Payroll Generated",
};

export const END_REASON_LABELS: Record<ZapierEndReason, string> = {
    unsubscribed: "Turned off in Zapier",
    gone: "Deleted in Zapier",
    revoked: "Key revoked",
    invalid_url: "Stopped: invalid Zapier address",
    failing: "Stopped after repeated delivery failures",
};

/** §6: the badge on a revoked row. */
export const REVOKE_LABELS: Record<ZapierRevokeReason, string> = {
    user: "Revoked",
    admin: "Revoked by admin",
    rotated: "Rotated",
    disconnect_all: "Disconnected",
};

/** §4: what a key's Zaps can see, by the viewer's role. */
export const scopeLine = (role: string | undefined) =>
    role === "employee" || role === "project_manager"
        ? "Zaps you build with your key see only your own time, attendance, leave and tasks."
        : "Zaps you build with your key see the whole company's data, like you do in the dashboard.";

export const CONNECT_STEPS =
    "In Zapier, choose Staff Time Tracker, click Sign in, and paste your key.";

/**
 * Whether the company may use Zapier, as far as the viewer can tell (§5).
 * Only admin, manager and HR can read billing status; for everyone else, and
 * while the status is not in, it is "unknown": the create button shows and
 * the API's answer decides.
 */
export type ZapierPlanState =
    | { kind: "unknown" }
    | { kind: "ok" }
    | { kind: "not_in_plan" }
    | { kind: "blocked"; message: string };

export const zapierPlanState = (
    status: IBillingStatus | null | undefined,
): ZapierPlanState => {
    if (!status) return { kind: "unknown" };
    if (status.blocked) {
        return {
            kind: "blocked",
            message:
                status.block?.message ||
                "Billing needs attention before Zapier can run.",
        };
    }
    if (!status.entitlements) return { kind: "unknown" };
    // `limits` is typed for its numeric ceilings; the flags are an object
    const flags = (
        status.entitlements.limits as Record<string, unknown> | null
    )?.feature_flags;
    const included =
        typeof flags === "object" &&
        flags !== null &&
        (flags as Record<string, unknown>).zapier === true;
    return included ? { kind: "ok" } : { kind: "not_in_plan" };
};

/**
 * The reason inside §5's "Zapier is paused for your company: {message}."
 * banner, or null while Zapier runs (or the viewer cannot tell).
 */
export const pausedReason = (plan: ZapierPlanState): string | null => {
    if (plan.kind === "not_in_plan") return "Zapier is not included in your plan";
    if (plan.kind === "blocked") return plan.message.replace(/[\s.]+$/, "");
    return null;
};

/** "1 key", "3 keys" */
export const plural = (count: number, noun: string) =>
    `${count} ${noun}${count === 1 ? "" : "s"}`;
