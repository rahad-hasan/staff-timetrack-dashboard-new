"use server";

import type { IResponse } from "@/types/type";
import type { ZapierRevealedKey } from "@/types/zapier";
import { baseApi } from "../baseApi";

/**
 * Key writes for the Zapier surface (docs/zapier_dashboard_spec.md §2). The
 * lists are read on mount, so they are route handlers instead
 * (/api/zapier/keys, /api/zapier/subscriptions).
 *
 * Zapier is not an OAuth provider: there is no provider token, so a 401 here
 * is the session itself (§6) and takes baseApi's normal /session-expired
 * path — no `providerAuthPrefix`.
 *
 * No cache tags, as for Slack: the key lists live in client state that the
 * panels re-read after each write, so a tag would only re-render the whole
 * settings route into the response.
 *
 * The plain key comes back from create and rotate only. The caller hands it
 * to the reveal dialog and drops it when that closes (§7.2).
 */
const BASE = "/zapier/keys";

/** The 404 the API gives an id that is not one of the caller's keys. */
const notFound = <T>(): IResponse<T> =>
    ({
        success: false,
        statusCode: 404,
        message: "API key not found",
    }) as IResponse<T>;

/**
 * Server actions take client input: an id goes into the API path, so only a
 * positive integer may (never "1/../x").
 */
const isKeyId = (id: unknown): id is number =>
    typeof id === "number" && Number.isSafeInteger(id) && id > 0;

/** Any Zapier role — 201 with `data.key` shown once (§2.1). */
export const createZapierKey = async (
    label: string,
): Promise<IResponse<ZapierRevealedKey>> =>
    await baseApi(BASE, {
        method: "POST",
        // the API's schema is strict: `label` and nothing else
        body: { label: typeof label === "string" ? label.trim() : "" },
    });

/** The key's owner only, even for an admin — 201 with a new `data.key` (§2.3). */
export const rotateZapierKey = async (
    id: number,
): Promise<IResponse<ZapierRevealedKey>> => {
    if (!isKeyId(id)) return notFound();
    return await baseApi(`${BASE}/${id}/rotate`, { method: "POST" });
};

/** The owner, or an admin for any key of the company — `data: null` (§2.4). */
export const revokeZapierKey = async (
    id: number,
): Promise<IResponse<null>> => {
    if (!isKeyId(id)) return notFound();
    return await baseApi(`${BASE}/${id}`, { method: "DELETE" });
};

/** Admin only — revokes every member's key and ends every zap (§2.5). */
export const disconnectZapier = async (): Promise<
    IResponse<{ revoked: number }>
> => await baseApi(BASE, { method: "DELETE" });
