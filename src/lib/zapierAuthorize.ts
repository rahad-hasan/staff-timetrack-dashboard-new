/** The consent page Zapier opens when a member clicks "Sign in" there. */
export const ZAPIER_AUTHORIZE_PATH = "/integrations/zapier/authorize";

/**
 * The one address sign-in may return to instead of /dashboard: the consent
 * page with its query. Anything else — another path, another origin, a
 * scheme — is null, so `?next=` can never be used to send someone elsewhere.
 */
export const safeNextPath = (next: string | null | undefined): string | null => {
    if (!next?.startsWith(`${ZAPIER_AUTHORIZE_PATH}?`)) return null;
    try {
        const base = "https://next.invalid";
        const url = new URL(next, base);
        return url.origin === base && url.pathname === ZAPIER_AUTHORIZE_PATH
            ? `${url.pathname}${url.search}`
            : null;
    } catch {
        return null;
    }
};

/** Sign-in that comes back to `next` (dropped unless it is allowed). */
export const loginPathFor = (next: string): string => {
    const safe = safeNextPath(next);
    return safe ? `/auth/login?next=${encodeURIComponent(safe)}` : "/auth/login";
};
