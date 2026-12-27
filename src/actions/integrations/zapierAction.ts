"use server";

import type { IResponse } from "@/types/type";
import type { ZapierAuthorization, ZapierAuthorizeParams } from "@/types/zapier";
import { baseApi } from "../baseApi";

/**
 * Writes for the Zapier surface (docs/zapier_dashboard_spec.md). The lists are
 * read on mount, so they are route handlers instead (/api/zapier/keys,
 * /api/zapier/subscriptions).
 *
 * No cache tags, as for Slack: the lists live in client state that the panels
 * re-read after each write, so a tag would only re-render the whole settings
 * route into the response.
 */
const BASE = "/zapier/keys";
const AUTHORIZE = "/zapier/oauth/authorize";

/**
 * The member clicked Allow on the consent page: a single-use code for Zapier,
 * inside the address to go to next. `expected` is who the page said it was
 * connecting. The session cookie is shared by every tab, so if another tab
 * signed someone else in meanwhile, nothing is granted.
 *
 * No redirects from here (session, billing): the page shows the answer.
 */
export const approveZapier = async (
    params: ZapierAuthorizeParams,
    expected: { email: string; company: string },
): Promise<IResponse<{ redirect_to: string }>> => {
    const { response_type, client_id, redirect_uri, state, code_challenge, code_challenge_method } =
        params;
    const request = {
        response_type,
        client_id,
        redirect_uri,
        state,
        code_challenge,
        code_challenge_method,
    };
    const current: IResponse<ZapierAuthorization> = await baseApi(AUTHORIZE, {
        query: request,
        redirectOnUnauthorized: false,
    });
    if (!current?.success || !current.data) {
        return current as unknown as IResponse<{ redirect_to: string }>;
    }
    if (
        current.data.user.email !== expected.email ||
        current.data.company.name !== expected.company
    ) {
        return {
            success: false,
            statusCode: 409,
            message:
                "You are now signed in with a different account. Reload this page and check who you are connecting.",
        } as IResponse<{ redirect_to: string }>;
    }
    return await baseApi(AUTHORIZE, {
        method: "POST",
        body: request,
        redirectOnUnauthorized: false,
        skipPaymentRedirect: true,
    });
};

/** The owner, or an admin for any connection of the company — `data: null`. */
export const disconnectZapierConnection = async (
    id: number,
): Promise<IResponse<null>> => {
    // Client input that goes into the API path: only a positive integer may.
    if (!(typeof id === "number" && Number.isSafeInteger(id) && id > 0)) {
        return {
            success: false,
            statusCode: 404,
            message: "Connection not found",
        } as IResponse<null>;
    }
    return await baseApi(`${BASE}/${id}`, { method: "DELETE" });
};

/** Admin only — ends every member's connection and every zap. */
export const disconnectZapier = async (): Promise<
    IResponse<{ revoked: number }>
> => await baseApi(BASE, { method: "DELETE" });
