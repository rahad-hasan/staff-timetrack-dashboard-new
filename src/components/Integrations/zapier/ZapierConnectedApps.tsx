"use client";

import { Button } from "@/components/ui/button";
import { hasRole, MANAGEMENT_ROLES } from "@/lib/roles";
import { useBillingStore } from "@/store/billingStore";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useState } from "react";
import { getIntegrationDef, IntegrationDef } from "../registry";
import { useZapierKeys, useZapierSubscriptions } from "./useZapierData";
import {
    CONNECT_STEPS,
    pausedReason,
    scopeLine,
    ZapierPlanState,
    zapierPlanState,
} from "./zapierCopy";
import { ZapierYourKeys } from "./ZapierKeys";
import {
    KeysSkeleton,
    LoadError,
    PausedBanner,
    ShowRevokedSwitch,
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
 * An admin's keys read is the whole company's, and the admin page already
 * has "Your keys" with everything else (§4), so the profile points there
 * rather than showing the same keys in two places.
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
                            Your keys and the company&apos;s connected zaps are under App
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

/** Every other Zapier role: own keys and own zaps (§4). */
const MemberCard = ({ role }: { role: string }) => {
    const def = zapierDef();
    const [includeRevoked, setIncludeRevoked] = useState(false);
    const [includeEnded, setIncludeEnded] = useState(false);
    const [page, setPage] = useState(1);

    // the API scopes both reads to the viewer for every role but admin
    const keys = useZapierKeys(includeRevoked);
    const zaps = useZapierSubscriptions(includeEnded, page);
    const { refetch: refetchKeys } = keys;
    const { refetch: refetchZaps } = zaps;

    // §5 — manager/HR read billing status (BillingGate keeps it current);
    // employees and PMs cannot, and learn from the API's answer instead
    const canReadBilling = hasRole(MANAGEMENT_ROLES, role);
    const billingStatus = useBillingStore((state) => state.status);
    const plan = canReadBilling ? zapierPlanState(billingStatus) : UNKNOWN_PLAN;
    const paused = pausedReason(plan);

    const onChanged = useCallback(() => {
        void refetchKeys({ silent: true });
        void refetchZaps({ silent: true });
    }, [refetchKeys, refetchZaps]);

    const ownKeys = keys.response?.data ?? [];
    const activeCount = ownKeys.filter((key) => key.revoked_at === null).length;

    return (
        <Card>
            <div className="flex flex-wrap items-center gap-2">
                <Image src={def.logo} width={50} height={50} className="w-4" alt="" />
                <p className="text-sm font-medium text-headingTextColor dark:text-darkTextPrimary">
                    Zapier
                </p>
                {keys.response && <ZapierStatusChip connected={activeCount > 0} />}
            </div>
            <p className="mt-2 text-xs text-subTextColor dark:text-darkTextSecondary max-w-md">
                {scopeLine(role)} {CONNECT_STEPS}
            </p>

            {paused && activeCount > 0 && (
                <div className="mt-3">
                    <PausedBanner reason={paused} />
                </div>
            )}

            <div className="mt-4">
                {keys.loading && !keys.response ? (
                    <KeysSkeleton />
                ) : keys.error && !keys.response ? (
                    <LoadError message={keys.error} onRetry={() => void keys.refetch()} />
                ) : (
                    <ZapierYourKeys
                        keys={ownKeys}
                        plan={plan}
                        canOpenBilling={canReadBilling}
                        onChanged={onChanged}
                        toolbar={
                            <ShowRevokedSwitch
                                checked={includeRevoked}
                                onCheckedChange={setIncludeRevoked}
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
 * create keys, so this is not gated on admin (§7.4). The server decides
 * whether to render it at all, from the live session role.
 */
const ZapierConnectedApps = ({ role }: { role: string }) =>
    role === "admin" ? <AdminPointer /> : <MemberCard role={role} />;

export default ZapierConnectedApps;
