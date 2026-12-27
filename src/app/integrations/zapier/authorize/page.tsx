import { baseApi } from "@/actions/baseApi";
import ZapierConsent, {
    ZapierConsentError,
} from "@/components/Integrations/zapier/ZapierConsent";
import { loginPathFor, ZAPIER_AUTHORIZE_PATH } from "@/lib/zapierAuthorize";
import type { IResponse } from "@/types/type";
import type { ZapierAuthorization, ZapierAuthorizeParams } from "@/types/zapier";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
    title: "Connect to Zapier · Staff Time Tracker",
};

const PARAMS = [
    "response_type",
    "client_id",
    "redirect_uri",
    "state",
    "code_challenge",
    "code_challenge_method",
] as const;

/**
 * Where Zapier's "Sign in" lands: the member sees which account and company
 * they are connecting, then allows or cancels. Outside (main_layout) on
 * purpose, as it runs in the small window Zapier opens. The API checks every
 * parameter; until it accepts them this page links nowhere, so a forged
 * request can never use it to redirect someone.
 */
export default async function ZapierAuthorizePage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const query = await searchParams;
    const params = Object.fromEntries(
        PARAMS.map((name) => {
            const value = query[name];
            return [name, typeof value === "string" ? value : ""];
        }),
    ) as unknown as ZapierAuthorizeParams;

    const res: IResponse<ZapierAuthorization> = await baseApi(
        "/zapier/oauth/authorize",
        { query: { ...params }, redirectOnUnauthorized: false },
    );

    // The middleware only sees whether a session cookie exists; this one has ended.
    if (res?.statusCode === 401) {
        redirect(
            loginPathFor(
                `${ZAPIER_AUTHORIZE_PATH}?${new URLSearchParams({ ...params })}`,
            ),
        );
    }
    if (!res?.success || !res.data) {
        return (
            <ZapierConsentError
                message={
                    // A validation answer names parameters; the member can only start again.
                    // (A coded refusal carries its code as the first error's path.)
                    res?.statusCode === 400 &&
                    res.errorMessages?.[0]?.path !== "OAUTH_INVALID_CLIENT"
                        ? "This connection request is incomplete. Go back to Zapier and click Sign in again."
                        : res?.message || "Something went wrong. Please try again."
                }
            />
        );
    }
    return <ZapierConsent params={params} authorization={res.data} />;
}
