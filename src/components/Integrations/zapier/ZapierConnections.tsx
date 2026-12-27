"use client";

import { disconnectZapierConnection } from "@/actions/integrations/zapierAction";
import { useViewerTimeZone } from "@/components/Common/ViewerTimeZone";
import { Button } from "@/components/ui/button";
import { actionErrorMessage } from "@/lib/actionErrors";
import { formatInstant } from "@/lib/timezone";
import { cn } from "@/lib/utils";
import type { ZapierConnection } from "@/types/zapier";
import { formatDistanceToNow } from "date-fns";
import { ExternalLink, Link2, Unlink } from "lucide-react";
import Link from "next/link";
import { ReactNode } from "react";
import { toast } from "sonner";
import { ZapierConfirmDialog } from "./ZapierConfirmDialog";
import {
    BILLING_PATH,
    CONNECT_STEPS,
    MAX_CONNECTIONS,
    plural,
    REVOKE_LABELS,
    ZAPIER_APP_URL,
    ZapierPlanState,
} from "./zapierCopy";

/** Shared by "Your connections" and an admin's "Other members". */
export const disconnectWithToast = async (
    connection: ZapierConnection,
    onChanged: () => void,
) => {
    try {
        const res = await disconnectZapierConnection(connection.id);
        if (res?.success) {
            toast.success("Disconnected. Zaps using it have stopped.");
        } else {
            toast.error(res?.message || "Could not disconnect.");
        }
    } catch (error) {
        toast.error(actionErrorMessage(error, "Could not disconnect."));
    }
    // a 404 / already-ended answer means the list is stale too
    onChanged();
};

interface ConnectionRowProps {
    connection: ZapierConnection;
    showOwner: boolean;
    onDisconnect: (connection: ZapierConnection) => Promise<void>;
}

const ConnectionRow = ({ connection, showOwner, onDisconnect }: ConnectionRowProps) => {
    const zone = useViewerTimeZone();
    const ended = connection.revoked_at !== null;
    const ownerName =
        connection.owner?.name || connection.owner?.email || "A former member";

    return (
        <li
            className={cn(
                "flex flex-col gap-3 rounded-lg border border-borderColor dark:border-darkBorder bg-bgSecondary/40 dark:bg-darkPrimaryBg/40 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between",
                ended && "opacity-60",
            )}
        >
            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-medium text-headingTextColor dark:text-darkTextPrimary">
                        {connection.label}
                    </p>
                    {ended && (
                        <span className="inline-flex items-center rounded-full border border-gray-200 dark:border-darkBorder bg-gray-100 dark:bg-darkBorder/40 px-2 py-0.5 text-[11px] font-medium text-gray-600 dark:text-darkTextSecondary">
                            {(connection.revoke_reason &&
                                REVOKE_LABELS[connection.revoke_reason]) ||
                                "Disconnected"}
                        </span>
                    )}
                </div>
                <p className="mt-1 text-xs text-subTextColor dark:text-darkTextSecondary">
                    {showOwner && (
                        <>
                            <span className="font-medium text-headingTextColor dark:text-darkTextPrimary">
                                {ownerName}
                            </span>
                            {" · "}
                        </>
                    )}
                    Connected {formatInstant(connection.created_at, zone)}
                    {" · "}
                    {connection.last_used_at ? (
                        <span
                            title={formatInstant(
                                connection.last_used_at,
                                zone,
                                "MMM d, yyyy h:mm a",
                            )}
                        >
                            Used{" "}
                            {formatDistanceToNow(new Date(connection.last_used_at), {
                                addSuffix: true,
                            })}
                        </span>
                    ) : (
                        "Never used"
                    )}
                    {connection.active_zaps > 0 && (
                        <>
                            {" · "}
                            {plural(connection.active_zaps, "instant trigger")} on
                        </>
                    )}
                </p>
            </div>

            {!ended && (
                <div className="flex shrink-0 items-center gap-2">
                    <ZapierConfirmDialog
                        trigger={
                            <Button
                                variant="outline2"
                                size="sm"
                                className="gap-1.5 text-red-600 hover:text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/30 hover:bg-red-50 dark:hover:bg-red-500/10"
                            >
                                <Unlink className="h-3.5 w-3.5" />
                                Disconnect
                            </Button>
                        }
                        title={
                            showOwner
                                ? `Disconnect ${ownerName}'s Zapier account?`
                                : "Disconnect this Zapier account?"
                        }
                        description={
                            connection.active_zaps > 0
                                ? "Zaps using it stop immediately. After reconnecting in Zapier, turn each instant-trigger Zap off and on again."
                                : "Zaps using it stop immediately and Zapier will ask to reconnect."
                        }
                        confirmText="Disconnect"
                        destructive
                        onConfirm={() => onDisconnect(connection)}
                    />
                </div>
            )}
        </li>
    );
};

interface ZapierConnectionListProps {
    connections: ZapierConnection[];
    showOwner: boolean;
    onDisconnect: (connection: ZapierConnection) => Promise<void>;
    emptyText: string;
}

export const ZapierConnectionList = ({
    connections,
    showOwner,
    onDisconnect,
    emptyText,
}: ZapierConnectionListProps) =>
    connections.length === 0 ? (
        <p className="rounded-lg border border-dashed border-borderColor dark:border-darkBorder px-3 py-4 text-center text-xs text-subTextColor dark:text-darkTextSecondary">
            {emptyText}
        </p>
    ) : (
        <ul className="space-y-2">
            {connections.map((connection) => (
                <ConnectionRow
                    key={connection.id}
                    connection={connection}
                    showOwner={showOwner}
                    onDisconnect={onDisconnect}
                />
            ))}
        </ul>
    );

const Notice = ({ text, action }: { text: string; action?: ReactNode }) => (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-borderColor dark:border-darkBorder bg-bgSecondary/40 dark:bg-darkPrimaryBg/40 px-3 py-2.5">
        <p className="text-xs text-subTextColor dark:text-darkTextSecondary">{text}</p>
        {action}
    </div>
);

interface ZapierYourConnectionsProps {
    /** The viewer's own connections (ended ones too while "Show ended" is on). */
    connections: ZapierConnection[];
    plan: ZapierPlanState;
    /** Management roles can open Billing; others get no link to it. */
    canOpenBilling: boolean;
    /** Re-read connections and zaps after a write. */
    onChanged: () => void;
    /** Rendered next to the title (the "Show ended" switch). */
    toolbar?: ReactNode;
}

/**
 * The viewer's own connections and the way to make one. Connecting happens in
 * Zapier (it sends the member to our consent page), so the button only opens
 * Zapier; the new connection shows up when this window gets focus again
 * (useLiveRead). An employee or PM, whose plan state is unknown here, is told
 * by the consent page if the plan refuses Zapier.
 */
export const ZapierYourConnections = ({
    connections,
    plan,
    canOpenBilling,
    onChanged,
    toolbar,
}: ZapierYourConnectionsProps) => {
    const activeCount = connections.filter((row) => row.revoked_at === null).length;
    const planAllows = plan.kind === "ok" || plan.kind === "unknown";
    const atCap = activeCount >= MAX_CONNECTIONS;

    return (
        <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <Link2 className="h-4 w-4 text-subTextColor dark:text-darkTextSecondary" />
                    <p className="text-sm font-medium text-headingTextColor dark:text-darkTextPrimary">
                        Your connections
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    {toolbar}
                    {ZAPIER_APP_URL && planAllows && !atCap && (
                        <Button asChild size="sm" className="gap-1.5">
                            <a href={ZAPIER_APP_URL} target="_blank" rel="noopener noreferrer">
                                {activeCount > 0 ? "Connect another" : "Connect to Zapier"}
                                <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                        </Button>
                    )}
                </div>
            </div>

            {planAllows && !atCap && (
                <p className="mt-2 text-xs text-subTextColor dark:text-darkTextSecondary">
                    {CONNECT_STEPS}
                </p>
            )}
            {planAllows && atCap && (
                <Notice
                    text={`You have ${MAX_CONNECTIONS} connections, the most a member can have. Disconnect one to connect another.`}
                />
            )}
            {plan.kind === "not_in_plan" && (
                <Notice
                    text="Zapier is not included in your current plan."
                    action={
                        canOpenBilling && (
                            <Button asChild size="sm">
                                <Link href={BILLING_PATH}>View plans</Link>
                            </Button>
                        )
                    }
                />
            )}
            {plan.kind === "blocked" && (
                <Notice
                    text="You can connect Zapier once billing is settled."
                    action={
                        canOpenBilling && (
                            <Button asChild size="sm" variant="outline2">
                                <Link href={BILLING_PATH}>Go to Billing</Link>
                            </Button>
                        )
                    }
                />
            )}

            <div className="mt-3">
                <ZapierConnectionList
                    connections={connections}
                    showOwner={false}
                    // a lapsed plan refuses new connections; ending one always works
                    onDisconnect={(row) => disconnectWithToast(row, onChanged)}
                    emptyText="You have not connected Zapier yet."
                />
            </div>
        </div>
    );
};
