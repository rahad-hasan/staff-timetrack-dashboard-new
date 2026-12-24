"use client";

import { disconnectZapier } from "@/actions/integrations/zapierAction";
import { Button } from "@/components/ui/button";
import { actionErrorMessage } from "@/lib/actionErrors";
import { useBillingStore } from "@/store/billingStore";
import { ArrowLeft, ExternalLink, Unlink, Users } from "lucide-react";
import Image from "next/image";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import type { IntegrationDef } from "../registry";
import { useZapierKeys, useZapierSubscriptions } from "./useZapierData";
import {
    pausedReason,
    plural,
    ZAPIER_APP_URL,
    zapierPlanState,
} from "./zapierCopy";
import { ZapierConfirmDialog } from "./ZapierDialogs";
import { revokeKeyWithToast, ZapierKeyList, ZapierYourKeys } from "./ZapierKeys";
import {
    KeysSkeleton,
    LoadError,
    PausedBanner,
    ShowRevokedSwitch,
    ZapierStatusChip,
} from "./ZapierShared";
import ZapierZapsTable from "./ZapierZapsTable";

const DISCONNECT_COPY =
    "Revokes every member's Zapier key and stops all Zaps for the whole company. Members can create new keys afterwards.";

interface ZapierIntegrationDetailProps {
    def: IntegrationDef;
    /** The admin's own user id (server session): splits "Your keys" from the rest. */
    viewerId?: number;
    onBack: () => void;
}

/**
 * Admin Settings → App Integrations → Zapier (zapier spec §4). Not an OAuth
 * card: no popup and no status endpoint (§7.1). The admin's keys read
 * returns every key in the company, so one read feeds both key sections.
 */
const ZapierIntegrationDetail = ({
    def,
    viewerId,
    onBack,
}: ZapierIntegrationDetailProps) => {
    const [includeRevoked, setIncludeRevoked] = useState(false);
    const [includeEnded, setIncludeEnded] = useState(false);
    const [page, setPage] = useState(1);

    const keys = useZapierKeys(includeRevoked);
    const zaps = useZapierSubscriptions(includeEnded, page);
    const { refetch: refetchKeys } = keys;
    const { refetch: refetchZaps } = zaps;

    // the layout's BillingGate keeps this current for admin/manager/HR (§5)
    const billingStatus = useBillingStore((state) => state.status);
    const plan = zapierPlanState(billingStatus);

    const onChanged = useCallback(() => {
        void refetchKeys({ silent: true });
        void refetchZaps({ silent: true });
    }, [refetchKeys, refetchZaps]);

    const all = keys.response?.data ?? [];
    const mine =
        viewerId === undefined ? [] : all.filter((key) => key.owner?.id === viewerId);
    const others =
        viewerId === undefined ? all : all.filter((key) => key.owner?.id !== viewerId);
    const activeCount = all.filter((key) => key.revoked_at === null).length;
    const paused = pausedReason(plan);

    const handleDisconnect = async () => {
        try {
            const res = await disconnectZapier();
            if (res?.success) {
                toast.success(`Revoked ${plural(res.data?.revoked ?? 0, "key")}`);
            } else {
                toast.error(res?.message || "Could not disconnect Zapier.");
            }
        } catch (error) {
            toast.error(actionErrorMessage(error, "Could not disconnect Zapier."));
        }
        onChanged();
    };

    return (
        <div className="mt-5">
            <button
                type="button"
                onClick={onBack}
                className="mb-4 flex items-center gap-1.5 text-sm text-subTextColor hover:text-headingTextColor dark:text-darkTextSecondary dark:hover:text-darkTextPrimary cursor-pointer"
            >
                <ArrowLeft className="h-4 w-4" />
                All integrations
            </button>

            <div className="rounded-2xl border border-borderColor dark:border-darkBorder bg-white dark:bg-darkSecondaryBg overflow-hidden">
                <div className="p-5 sm:p-6">
                    <div className="flex items-start gap-4">
                        <div className="h-12 w-12 rounded-xl bg-bgSecondary dark:bg-darkPrimaryBg border border-borderColor dark:border-darkBorder flex items-center justify-center shrink-0">
                            <Image src={def.logo} width={50} height={50} className="w-6" alt="" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-base font-semibold text-headingTextColor dark:text-darkTextPrimary">
                                    {def.name}
                                </h3>
                                {keys.response && <ZapierStatusChip connected={activeCount > 0} />}
                            </div>
                            <p className="mt-1 text-xs text-subTextColor dark:text-darkTextSecondary max-w-md">
                                {def.blurb}
                            </p>
                        </div>
                    </div>

                    <div className="mt-5 rounded-lg border border-borderColor dark:border-darkBorder bg-bgSecondary/40 dark:bg-darkPrimaryBg/40 p-4">
                        <p className="text-sm font-medium text-headingTextColor dark:text-darkTextPrimary">
                            How it works
                        </p>
                        <ul className="mt-2 space-y-1.5 text-xs text-subTextColor dark:text-darkTextSecondary list-disc pl-4">
                            <li>
                                Create a key below. In Zapier, choose Staff Time Tracker, click
                                Sign in, and paste the key.
                                {ZAPIER_APP_URL && (
                                    <>
                                        {" "}
                                        <a
                                            href={ZAPIER_APP_URL}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline"
                                        >
                                            Open Zapier
                                            <ExternalLink className="h-3 w-3" />
                                        </a>
                                    </>
                                )}
                            </li>
                            <li>
                                A key acts as the member who created it, with their current
                                role: admin, manager and HR keys see the whole company&apos;s
                                data, as they do in the dashboard; other members&apos; keys see
                                only their own. Payroll triggers work only with admin and HR
                                keys.
                            </li>
                            <li>
                                Every member can create their own keys under Settings → Profile
                                → Connected apps.
                            </li>
                            <li>
                                Instant triggers (leave, projects, tasks, payroll) are listed
                                under Connected zaps. Zapier checks time entries, check-ins and
                                new members every few minutes instead, so those Zaps never show
                                there.
                            </li>
                        </ul>
                    </div>

                    {paused && activeCount > 0 && (
                        <div className="mt-5">
                            <PausedBanner reason={paused} />
                        </div>
                    )}

                    <div className="mt-6">
                        {keys.loading && !keys.response ? (
                            <KeysSkeleton />
                        ) : keys.error && !keys.response ? (
                            <LoadError message={keys.error} onRetry={() => void keys.refetch()} />
                        ) : (
                            <>
                                <ZapierYourKeys
                                    keys={mine}
                                    plan={plan}
                                    canOpenBilling
                                    onChanged={onChanged}
                                    toolbar={
                                        <ShowRevokedSwitch
                                            checked={includeRevoked}
                                            onCheckedChange={setIncludeRevoked}
                                        />
                                    }
                                />

                                <div className="mt-6 border-t border-borderColor dark:border-darkBorder pt-5">
                                    <div className="flex items-center gap-2">
                                        <Users className="h-4 w-4 text-subTextColor dark:text-darkTextSecondary" />
                                        <p className="text-sm font-medium text-headingTextColor dark:text-darkTextPrimary">
                                            All members&apos; keys
                                        </p>
                                    </div>
                                    <p className="mt-1 text-xs text-subTextColor dark:text-darkTextSecondary">
                                        You can revoke any member&apos;s key. Only its owner can
                                        rotate it.
                                    </p>
                                    <div className="mt-3">
                                        {/* §7.3 — no Rotate on someone else's key */}
                                        <ZapierKeyList
                                            keys={others}
                                            showOwner
                                            onRevoke={(key) => revokeKeyWithToast(key, onChanged)}
                                            emptyText={
                                                includeRevoked
                                                    ? "No other member has created a Zapier key."
                                                    : "No other member has an active Zapier key."
                                            }
                                        />
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    <div className="mt-6 border-t border-borderColor dark:border-darkBorder pt-5">
                        <ZapierZapsTable
                            title="Connected zaps"
                            read={zaps}
                            showOwner
                            includeEnded={includeEnded}
                            onIncludeEndedChange={(value) => {
                                setIncludeEnded(value);
                                setPage(1);
                            }}
                            page={page}
                            onPageChange={setPage}
                        />
                    </div>

                    {activeCount > 0 && (
                        <div className="mt-6 rounded-lg border border-red-200 dark:border-red-500/30 bg-red-50/40 dark:bg-red-500/5 p-4">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-red-700 dark:text-red-300">
                                        Disconnect Zapier
                                    </p>
                                    <p className="mt-0.5 text-xs text-subTextColor dark:text-darkTextSecondary max-w-md">
                                        {DISCONNECT_COPY}
                                    </p>
                                </div>
                                <ZapierConfirmDialog
                                    trigger={
                                        <Button
                                            variant="outline2"
                                            size="sm"
                                            className="gap-2 shrink-0 text-red-600 hover:text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/30 hover:bg-red-50 dark:hover:bg-red-500/10"
                                        >
                                            <Unlink className="h-3.5 w-3.5" />
                                            Disconnect Zapier
                                        </Button>
                                    }
                                    title="Disconnect Zapier for the whole company?"
                                    description={DISCONNECT_COPY}
                                    confirmText="Disconnect"
                                    destructive
                                    typeToConfirm="DISCONNECT"
                                    onConfirm={handleDisconnect}
                                />
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ZapierIntegrationDetail;
