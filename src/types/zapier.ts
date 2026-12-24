/**
 * Wire shapes of the Zapier key routes (`/api/v1/zapier/keys`,
 * `/api/v1/zapier/subscriptions`) — docs/zapier_dashboard_spec.md §2.
 */

export type ZapierRevokeReason = "user" | "admin" | "rotated" | "disconnect_all";

export interface ZapierKeyOwner {
    id: number;
    name: string | null;
    email?: string | null;
}

/** A key as the dashboard sees it: a preview, never the secret. */
export interface ZapierKey {
    id: number;
    label: string;
    key_preview: string;
    owner: ZapierKeyOwner;
    created_at: string;
    /** Written at most once every 5 minutes; null = never used. */
    last_used_at: string | null;
    revoked_at: string | null;
    revoke_reason: ZapierRevokeReason | null;
    rotated_from_id: number | null;
    /**
     * Live instant-trigger subscriptions of this key. Polled triggers never
     * create one, so 0 does NOT mean unused — `last_used_at` says that.
     */
    active_zaps: number;
}

/**
 * The create (§2.1) and rotate (§2.3) answers — the only two that carry the
 * plain `key`. It goes to the reveal dialog and nowhere else.
 */
export interface ZapierRevealedKey extends ZapierKey {
    key: string;
    /** Rotate only: how many instant triggers the old key's rotation ended. */
    instant_triggers_ended?: number;
}

export type ZapierEndReason =
    | "unsubscribed"
    | "gone"
    | "revoked"
    | "invalid_url"
    | "failing";

/** One connected zap (§2.6). The hook URL is a secret and never sent. */
export interface ZapierSubscription {
    id: number;
    event: string;
    created_at: string;
    ended_at: string | null;
    end_reason: ZapierEndReason | null;
    last_delivery_at: string | null;
    /** null for a timeout */
    last_status: number | null;
    last_error: string | null;
    consecutive_failures: number;
    key: {
        id: number;
        label: string;
        key_preview: string;
        owner: { id: number; name: string | null };
    };
}
