"use client";

import { approveZapier } from "@/actions/integrations/zapierAction";
import zapierLogo from "@/assets/integrations/zapier.svg";
import logoLight from "@/assets/logo-with-text-dark.png";
import logoDark from "@/assets/logo-with-text.webp";
import { Button } from "@/components/ui/button";
import { actionErrorMessage } from "@/lib/actionErrors";
import { signOut } from "@/lib/clientSession";
import { loginPathFor } from "@/lib/zapierAuthorize";
import type { ZapierAuthorization, ZapierAuthorizeParams } from "@/types/zapier";
import { ArrowLeftRight, Check, Loader2 } from "lucide-react";
import Image from "next/image";
import { ReactNode, useState } from "react";
import { consentScopes } from "./zapierCopy";

const Frame = ({ children }: { children: ReactNode }) => (
    <main className="flex min-h-screen w-full items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-borderColor dark:border-darkBorder bg-white dark:bg-darkPrimaryBg p-6 shadow-sm sm:p-8">
            <div className="flex items-center justify-center gap-4">
                <Image src={logoLight} alt="Staff Time Tracker" width={130} className="dark:hidden" priority />
                <Image src={logoDark} alt="Staff Time Tracker" width={130} className="hidden dark:block" priority />
                <ArrowLeftRight className="h-4 w-4 shrink-0 text-subTextColor dark:text-darkTextSecondary" aria-hidden />
                <Image src={zapierLogo} alt="Zapier" width={32} height={32} />
            </div>
            {children}
        </div>
    </main>
);

const Problem = ({ children }: { children: ReactNode }) => (
    <p
        role="alert"
        className="mt-5 rounded-lg border border-red-200 dark:border-red-500/30 bg-red-50/70 dark:bg-red-500/10 px-3 py-2.5 text-sm text-red-700 dark:text-red-300"
    >
        {children}
    </p>
);

/** The request cannot go ahead: no buttons, and no link back (see the page). */
export const ZapierConsentError = ({ message }: { message: string }) => (
    <Frame>
        <h1 className="mt-6 text-center text-xl font-semibold text-headingTextColor dark:text-darkTextPrimary">
            Can&apos;t connect to Zapier
        </h1>
        <Problem>{message}</Problem>
        <p className="mt-4 text-center text-xs text-subTextColor dark:text-darkTextSecondary">
            You can close this window and return to Zapier.
        </p>
    </Frame>
);

const ZapierConsent = ({
    params,
    authorization,
}: {
    params: ZapierAuthorizeParams;
    authorization: ZapierAuthorization;
}) => {
    const { user, company, deny_url } = authorization;
    /** Stays set once the browser is leaving, so nothing is clicked twice. */
    const [busy, setBusy] = useState<"allow" | "cancel" | "switch" | null>(null);
    const [error, setError] = useState<string | null>(null);

    const fail = (message: string) => {
        setError(message);
        setBusy(null);
    };

    const allow = async () => {
        setBusy("allow");
        setError(null);
        try {
            const res = await approveZapier(params, {
                email: user.email,
                company: company.name,
            });
            if (res?.success && res.data?.redirect_to) {
                window.location.assign(res.data.redirect_to);
                return;
            }
            // Signed out meanwhile: a reload goes through sign-in and back here.
            if (res?.statusCode === 401) {
                window.location.reload();
                return;
            }
            fail(res?.message || "Could not connect. Please try again.");
        } catch (caught) {
            fail(actionErrorMessage(caught, "Could not connect. Please try again."));
        }
    };

    const switchAccount = async () => {
        setBusy("switch");
        setError(null);
        const here = window.location.pathname + window.location.search;
        if (!(await signOut(loginPathFor(here)))) {
            fail("Could not sign out. Check your connection and try again.");
        }
    };

    return (
        <Frame>
            <h1 className="mt-6 text-center text-xl font-semibold text-headingTextColor dark:text-darkTextPrimary">
                Connect Zapier to {company.name}?
            </h1>

            <div className="mt-5 flex items-center justify-between gap-3 rounded-lg border border-borderColor dark:border-darkBorder bg-bgSecondary/40 dark:bg-darkSecondaryBg px-3 py-2.5">
                <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-headingTextColor dark:text-darkTextPrimary">
                        {user.name || user.email}
                    </p>
                    <p className="truncate text-xs text-subTextColor dark:text-darkTextSecondary">
                        {user.email}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => void switchAccount()}
                    disabled={busy !== null}
                    className="shrink-0 cursor-pointer text-xs font-medium text-primary hover:underline disabled:opacity-60"
                >
                    Not you?
                </button>
            </div>

            <p className="mt-5 text-sm font-medium text-headingTextColor dark:text-darkTextPrimary">
                Your Zaps will be able to:
            </p>
            <ul className="mt-2 space-y-2 text-sm text-subTextColor dark:text-darkTextSecondary">
                {consentScopes(user.role).map((line) => (
                    <li key={line} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
                        {line}
                    </li>
                ))}
            </ul>

            {error && <Problem>{error}</Problem>}

            <div className="mt-6 grid grid-cols-2 gap-3">
                <Button
                    type="button"
                    variant="outline2"
                    disabled={busy !== null}
                    onClick={() => {
                        setBusy("cancel");
                        window.location.assign(deny_url);
                    }}
                >
                    Cancel
                </Button>
                <Button
                    type="button"
                    className="gap-2"
                    disabled={busy !== null}
                    onClick={() => void allow()}
                >
                    {busy === "allow" && <Loader2 className="h-4 w-4 animate-spin" />}
                    Allow
                </Button>
            </div>
            <p className="mt-4 text-center text-xs text-subTextColor dark:text-darkTextSecondary">
                You can disconnect at any time in Staff Time Tracker&apos;s settings.
            </p>
        </Frame>
    );
};

export default ZapierConsent;
