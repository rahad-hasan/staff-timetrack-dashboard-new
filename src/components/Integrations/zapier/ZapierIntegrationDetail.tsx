"use client";

import { disconnectZapier } from "@/actions/integrations/zapierAction";
import { Button } from "@/components/ui/button";
import { actionErrorMessage } from "@/lib/actionErrors";
import { useBillingStore } from "@/store/billingStore";
import { ArrowLeft, Unlink, Users } from "lucide-react";
import Image from "next/image";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import type { IntegrationDef } from "../registry";
import { useZapierConnections, useZapierSubscriptions } from "./useZapierData";
import {
    pausedReason,
    plural,
    zapierPlanState,
} from "./zapierCopy";
import { ZapierConfirmDialog } from "./ZapierConfirmDialog";
import {
    disconnectWithToast,
    ZapierConnectionList,
    ZapierYourConnections,
} from "./ZapierConnections";
import {
    ConnectionsSkeleton,
    LoadError,
    PausedBanner,
    ShowEndedSwitch,
    ZapierStatusChip,
} from "./ZapierShared";
import ZapierZapsTable from "./ZapierZapsTable";

const DISCONNECT_COPY =
    "Ends every member's Zapier connection and stops all Zaps for the whole company. Members can connect again afterwards; instant-trigger Zaps must then be turned off and on again.";

interface ZapierIntegrationDetailProps {
    def: IntegrationDef;
    /** The admin's own user id (server session): splits "Your connections" from the rest. */
    viewerId?: number;
    onBack: () => void;
}

/**
 * Admin Settings → App Integrations → Zapier (zapier spec §4). The admin's
 * read returns every connection in the company, so one read feeds both
 * sections.
 */
const ZapierIntegrationDetail = ({
    def,
    viewerId,
    onBack,
}: ZapierIntegrationDetailProps) => {
    const [showEnded, setShowEnded] = useState(false);
    const [includeEnded, setIncludeEnded] = useState(false);
    const [page, setPage] = useState(1);

    const connections = useZapierConnections(showEnded);
    const zaps = useZapierSubscriptions(includeEnded, page);
    const { refetch: refetchConnections } = connections;
    const { refetch: refetchZaps } = zaps;

    // the layout's BillingGate keeps this current for admin/manager/HR (§5)
    const billingStatus = useBillingStore((state) => state.status);
    const plan = zapierPlanState(billingStatus);

    const onChanged = useCallback(() => {
        void refetchConnections({ silent: true });
        void refetchZaps({ silent: true });
    }, [refetchConnections, refetchZaps]);

    const all = connections.response?.data ?? [];
    const mine =
        viewerId === undefined ? [] : all.filter((row) => row.owner?.id === viewerId);
    const others =
        viewerId === undefined ? all : all.filter((row) => row.owner?.id !== viewerId);
    const activeCount = all.filter((row) => row.revoked_at === null).length;
    const paused = pausedReason(plan);

    const handleDisconnect = async () => {
        try {
            const res = await disconnectZapier();
            if (res?.success) {
                toast.success(`Ended ${plural(res.data?.revoked ?? 0, "connection")}`);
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
                                {connections.response && <ZapierStatusChip connected={activeCount > 0} />}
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
                                A connection acts as the member who made it, with their
                                current role: Zaps of admins, managers and HR see the whole
                                company&apos;s data, as they do in the dashboard; other
                                members&apos; Zaps see only their own. Payroll triggers work
                                only for admins and HR.
                            </li>
                            <li>
                                Every member can connect their own Zapier account under
                                Settings → Profile → Connected apps.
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
                        {connections.loading && !connections.response ? (
                            <ConnectionsSkeleton />
                        ) : connections.error && !connections.response ? (
                            <LoadError message={connections.error} onRetry={() => void connections.refetch()} />
                        ) : (
                            <>
                                <ZapierYourConnections
                                    connections={mine}
                                    plan={plan}
                                    canOpenBilling
                                    onChanged={onChanged}
                                    toolbar={
                                        <ShowEndedSwitch
                                            checked={showEnded}
                                            onCheckedChange={setShowEnded}
                                        />
                                    }
                                />

                                <div className="mt-6 border-t border-borderColor dark:border-darkBorder pt-5">
                                    <div className="flex items-center gap-2">
                                        <Users className="h-4 w-4 text-subTextColor dark:text-darkTextSecondary" />
                                        <p className="text-sm font-medium text-headingTextColor dark:text-darkTextPrimary">
                                            Other members
                                        </p>
                                    </div>
                                    <p className="mt-1 text-xs text-subTextColor dark:text-darkTextSecondary">
                                        You can disconnect any member&apos;s Zapier account.
                                    </p>
                                    <div className="mt-3">
                                        <ZapierConnectionList
                                            connections={others}
                                            showOwner
                                            onDisconnect={(row) => disconnectWithToast(row, onChanged)}
                                            emptyText={
                                                showEnded
                                                    ? "No other member has connected Zapier."
                                                    : "No other member is connected to Zapier."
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
