"use client";

import { Button } from "@/components/ui/button";
import { hasRole, MANAGEMENT_ROLES } from "@/lib/roles";
import { useBillingStore } from "@/store/billingStore";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useState } from "react";
import { getIntegrationDef, IntegrationDef } from "../registry";
import { useZapierConnections, useZapierSubscriptions } from "./useZapierData";
import {
    pausedReason,
    scopeLine,
    ZapierPlanState,
    zapierPlanState,
} from "./zapierCopy";
import { ZapierYourConnections } from "./ZapierConnections";
import {
    ConnectionsSkeleton,
    LoadError,
    PausedBanner,
    ShowEndedSwitch,
    ZapierStatusChip,
} from "./ZapierShared";
import ZapierZapsTable from "./ZapierZapsTable";

const UNKNOWN_PLAN: ZapierPlanState = { kind: "unknown" };

const ADMIN_ZAPIER_URL = `/settings?tab=${encodeURIComponent("App Integrations")}&app=zapier`;

const zapierDef = () => getIntegrationDef("zapier") as IntegrationDef;

/** The card frame both variants share. */
const Card = ({ children }: { children: React.ReactNode }) => (
    <div className="mt-3 max-w-2xl">
        <div className="rounded-lg border border-borderColor dark:border-darkBorder bg-bgSecondary/40 dark:bg-darkPrimaryBg/40 p-4">
            {children}
        </div>
    </div>
);

/**
 * An admin's read is the whole company's, and the admin page already has
 * "Your connections" with everything else, so the profile points there
 * rather than showing the same list in two places.
 */
const AdminPointer = () => {
    const def = zapierDef();
    return (
        <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                    <Image src={def.logo} width={50} height={50} className="w-4" alt="" />
                    <div className="min-w-0">
                        <p className="text-sm font-medium text-headingTextColor dark:text-darkTextPrimary">
                            Zapier
                        </p>
                        <p className="text-xs text-subTextColor dark:text-darkTextSecondary">
                            Your connection and the company&apos;s Zaps are under App
                            Integrations.
                        </p>
                    </div>
                </div>
                <Button asChild size="sm" variant="outline2">
                    <Link href={ADMIN_ZAPIER_URL}>Manage Zapier</Link>
                </Button>
            </div>
        </Card>
    );
};

/** Every other Zapier role: own connections and own zaps. */
const MemberCard = ({ role }: { role: string }) => {
    const def = zapierDef();
    const [showEnded, setShowEnded] = useState(false);
    const [includeEnded, setIncludeEnded] = useState(false);
    const [page, setPage] = useState(1);

    // the API scopes both reads to the viewer for every role but admin
    const connections = useZapierConnections(showEnded);
    const zaps = useZapierSubscriptions(includeEnded, page);
    const { refetch: refetchConnections } = connections;
    const { refetch: refetchZaps } = zaps;

    // §5 — manager/HR read billing status (BillingGate keeps it current);
    // employees and PMs cannot, and learn from the API's answer instead
    const canReadBilling = hasRole(MANAGEMENT_ROLES, role);
    const billingStatus = useBillingStore((state) => state.status);
    const plan = canReadBilling ? zapierPlanState(billingStatus) : UNKNOWN_PLAN;
    const paused = pausedReason(plan);

    const onChanged = useCallback(() => {
        void refetchConnections({ silent: true });
        void refetchZaps({ silent: true });
    }, [refetchConnections, refetchZaps]);

    const own = connections.response?.data ?? [];
    const activeCount = own.filter((row) => row.revoked_at === null).length;

    return (
        <Card>
            <div className="flex flex-wrap items-center gap-2">
                <Image src={def.logo} width={50} height={50} className="w-4" alt="" />
                <p className="text-sm font-medium text-headingTextColor dark:text-darkTextPrimary">
                    Zapier
                </p>
                {connections.response && <ZapierStatusChip connected={activeCount > 0} />}
            </div>
            <p className="mt-2 text-xs text-subTextColor dark:text-darkTextSecondary max-w-md">
                {scopeLine(role)}
            </p>

            {paused && activeCount > 0 && (
                <div className="mt-3">
                    <PausedBanner reason={paused} />
                </div>
            )}

            <div className="mt-4">
                {connections.loading && !connections.response ? (
                    <ConnectionsSkeleton />
                ) : connections.error && !connections.response ? (
                    <LoadError message={connections.error} onRetry={() => void connections.refetch()} />
                ) : (
                    <ZapierYourConnections
                        connections={own}
                        plan={plan}
                        canOpenBilling={canReadBilling}
                        onChanged={onChanged}
                        toolbar={
                            <ShowEndedSwitch
                                checked={showEnded}
                                onCheckedChange={setShowEnded}
                            />
                        }
                    />
                )}
            </div>

            <div className="mt-5 border-t border-borderColor dark:border-darkBorder pt-4">
                <ZapierZapsTable
                    title="Your connected zaps"
                    read={zaps}
                    showOwner={false}
                    includeEnded={includeEnded}
                    onIncludeEndedChange={(value) => {
                        setIncludeEnded(value);
                        setPage(1);
                    }}
                    page={page}
                    onPageChange={setPage}
                />
            </div>
        </Card>
    );
};

/**
 * Profile → Connected apps → Zapier (zapier spec §4): every Zapier role may
 * connect, so this is not gated on admin. The server decides
 * whether to render it at all, from the live session role.
 */
const ZapierConnectedApps = ({ role }: { role: string }) =>
    role === "admin" ? <AdminPointer /> : <MemberCard role={role} />;

export default ZapierConnectedApps;
