import type { IBillingStatus } from "@/types/billing";
import type { ZapierEndReason, ZapierRevokeReason } from "@/types/zapier";

/** The API's cap: more active connections per member is a 409. */
export const MAX_CONNECTIONS = 10;

/**
 * The Zapier app's invite or public URL: where "Connect to Zapier" goes.
 * Unset, or anything that is not an https zapier.com address, renders the
 * steps without a button.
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
    revoked: "Disconnected",
    invalid_url: "Stopped: invalid Zapier address",
    failing: "Stopped after repeated delivery failures",
};

/** The badge on an ended connection. */
export const REVOKE_LABELS: Record<ZapierRevokeReason, string> = {
    user: "Disconnected",
    admin: "Disconnected by admin",
    disconnect_all: "Disconnected",
    expired: "Expired: not used for 90 days",
    code_replay: "Stopped for security",
    rotated: "Old API key",
    auth_migrated: "Old API key",
};

const isMemberRole = (role: string | undefined) =>
    role === "employee" || role === "project_manager";

/** What a member's Zaps can see, by the viewer's role. */
export const scopeLine = (role: string | undefined) =>
    isMemberRole(role)
        ? "Your Zaps see only your own time, attendance, leave and tasks, and the projects you are assigned to."
        : "Your Zaps see the whole company's data, like you do in the dashboard.";

/** The consent page: what clicking Allow grants, by role (the API decides). */
export const consentScopes = (role: string): string[] => [
    isMemberRole(role)
        ? "Read your own time entries, attendance, leave and tasks, and the projects you are assigned to"
        : "Read the whole company's time entries, attendance, leave, projects, tasks and members",
    ...(role === "admin" || role === "hr" ? ["Know when payroll is generated"] : []),
    "Create tasks, projects and clients, and change a task's status, where your role allows it",
];

/** How to connect, for the button and for when no app address is configured. */
export const CONNECT_STEPS = ZAPIER_APP_URL
    ? "Zapier opens in a new tab. When it asks you to connect Staff Time Tracker, click Sign in, then Allow."
    : "In Zapier, choose Staff Time Tracker, click Sign in, then Allow.";

/**
 * Whether the company may use Zapier, as far as the viewer can tell (§5).
 * Only admin, manager and HR can read billing status; for everyone else, and
 * while the status is not in, it is "unknown": the connect button shows and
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

/** "1 zap", "3 zaps" */
export const plural = (count: number, noun: string) =>
    `${count} ${noun}${count === 1 ? "" : "s"}`;
