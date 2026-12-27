/**
 * Wire shapes of the Zapier dashboard routes (`/api/v1/zapier/keys`,
 * `/zapier/subscriptions`, `/zapier/oauth/authorize`) —
 * docs/zapier_dashboard_spec.md. The API still calls the list "keys".
 */

export type ZapierRevokeReason =
    | "user"
    | "admin"
    | "disconnect_all"
    | "expired"
    | "code_replay"
    /** API keys, retired when sign-in replaced them */
    | "rotated"
    | "auth_migrated";

/** One Zapier account a member connected by signing in. */
export interface ZapierConnection {
    id: number;
    label: string;
    owner: { id: number; name: string | null; email?: string | null };
    created_at: string;
    /** Written at most once every 5 minutes. */
    last_used_at: string | null;
    revoked_at: string | null;
    revoke_reason: ZapierRevokeReason | null;
    /**
     * Live instant-trigger subscriptions. Polled triggers never create one,
     * so 0 does NOT mean unused — `last_used_at` says that.
     */
    active_zaps: number;
}

/** What Zapier sends to the consent page; passed to the API unchanged. */
export interface ZapierAuthorizeParams {
    response_type: string;
    client_id: string;
    redirect_uri: string;
    state: string;
    code_challenge: string;
    code_challenge_method: string;
}

/** `GET /zapier/oauth/authorize`: who would be connected. */
export interface ZapierAuthorization {
    user: { name: string | null; email: string; role: string };
    company: { name: string };
    /** Zapier's own address for "the member said no". */
    deny_url: string;
}

export type ZapierEndReason =
    | "unsubscribed"
    | "gone"
    | "revoked"
    | "invalid_url"
    | "failing";

/** One connected zap. The hook URL is a secret and never sent. */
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
        owner: { id: number; name: string | null };
    };
}
