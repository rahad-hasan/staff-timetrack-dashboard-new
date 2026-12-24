"use client";

import {
    revokeZapierKey,
    rotateZapierKey,
} from "@/actions/integrations/zapierAction";
import { useViewerTimeZone } from "@/components/Common/ViewerTimeZone";
import { Button } from "@/components/ui/button";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { actionErrorMessage } from "@/lib/actionErrors";
import { formatInstant } from "@/lib/timezone";
import { cn } from "@/lib/utils";
import type { ZapierKey } from "@/types/zapier";
import { formatDistanceToNow } from "date-fns";
import { KeyRound, Plus, RefreshCw, Trash2 } from "lucide-react";
import Link from "next/link";
import { ReactNode, useState } from "react";
import { toast } from "sonner";
import {
    CreateKeyDialog,
    RevealedKey,
    RevealKeyDialog,
    toRevealed,
    ZapierConfirmDialog,
} from "./ZapierDialogs";
import {
    BILLING_PATH,
    MAX_ACTIVE_KEYS,
    plural,
    REVOKE_LABELS,
    ZapierPlanState,
} from "./zapierCopy";

const isRefusal = (statusCode: unknown) =>
    statusCode === 402 || statusCode === 403;

/** §3.3 — shared by "Your keys" and an admin's "All members' keys". */
export const revokeKeyWithToast = async (
    key: ZapierKey,
    onChanged: () => void,
) => {
    try {
        const res = await revokeZapierKey(key.id);
        if (res?.success) {
            toast.success("Key revoked. Zaps using it have stopped.");
        } else {
            toast.error(res?.message || "Could not revoke the key.");
        }
    } catch (error) {
        toast.error(actionErrorMessage(error, "Could not revoke the key."));
    }
    // a 404 / already-revoked answer means the list is stale too (§6)
    onChanged();
};

/* ---------------- rows ---------------- */

interface KeyRowProps {
    zapierKey: ZapierKey;
    showOwner: boolean;
    /** Rotate is the owner's alone (§7.3) and needs a plan that allows Zapier. */
    onRotate?: (key: ZapierKey) => Promise<(() => void) | void>;
    onRevoke: (key: ZapierKey) => Promise<void>;
}

const KeyRow = ({ zapierKey, showOwner, onRotate, onRevoke }: KeyRowProps) => {
    const zone = useViewerTimeZone();
    const revoked = zapierKey.revoked_at !== null;
    const ownerName =
        zapierKey.owner?.name || zapierKey.owner?.email || "A former member";

    return (
        <li
            className={cn(
                "flex flex-col gap-3 rounded-lg border border-borderColor dark:border-darkBorder bg-bgSecondary/40 dark:bg-darkPrimaryBg/40 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between",
                revoked && "opacity-60",
            )}
        >
            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-medium text-headingTextColor dark:text-darkTextPrimary">
                        {zapierKey.label}
                    </p>
                    {revoked && (
                        <span className="inline-flex items-center rounded-full border border-gray-200 dark:border-darkBorder bg-gray-100 dark:bg-darkBorder/40 px-2 py-0.5 text-[11px] font-medium text-gray-600 dark:text-darkTextSecondary">
                            {(zapierKey.revoke_reason &&
                                REVOKE_LABELS[zapierKey.revoke_reason]) ||
                                "Revoked"}
                        </span>
                    )}
                </div>
                <p className="mt-0.5 font-mono text-[11px] text-subTextColor dark:text-darkTextSecondary">
                    {zapierKey.key_preview}
                </p>
                <p className="mt-1 text-xs text-subTextColor dark:text-darkTextSecondary">
                    {showOwner && (
                        <>
                            <span className="font-medium text-headingTextColor dark:text-darkTextPrimary">
                                {ownerName}
                            </span>
                            {" · "}
                        </>
                    )}
                    Created {formatInstant(zapierKey.created_at, zone)}
                    {" · "}
                    {zapierKey.last_used_at ? (
                        <span
                            title={formatInstant(
                                zapierKey.last_used_at,
                                zone,
                                "MMM d, yyyy h:mm a",
                            )}
                        >
                            Used{" "}
                            {formatDistanceToNow(new Date(zapierKey.last_used_at), {
                                addSuffix: true,
                            })}
                        </span>
                    ) : (
                        "Never used"
                    )}
                    {zapierKey.active_zaps > 0 && (
                        <>
                            {" · "}
                            {plural(zapierKey.active_zaps, "instant trigger")} on
                        </>
                    )}
                </p>
            </div>

            {/* §6 — a revoked row has no actions */}
            {!revoked && (
                <div className="flex shrink-0 items-center gap-2">
                    {onRotate && (
                        <ZapierConfirmDialog
                            trigger={
                                <Button variant="outline2" size="sm" className="gap-1.5">
                                    <RefreshCw className="h-3.5 w-3.5" />
                                    Rotate
                                </Button>
                            }
                            title="Rotate this key?"
                            description="The current key stops working immediately and its instant triggers are turned off. You'll get a new key to paste into Zapier (reconnect the account there)."
                            confirmText="Rotate key"
                            onConfirm={() => onRotate(zapierKey)}
                        />
                    )}
                    <ZapierConfirmDialog
                        trigger={
                            <Button
                                variant="outline2"
                                size="sm"
                                className="gap-1.5 text-red-600 hover:text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/30 hover:bg-red-50 dark:hover:bg-red-500/10"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                                Revoke
                            </Button>
                        }
                        title={showOwner ? `Revoke ${ownerName}'s key?` : "Revoke this key?"}
                        description="Zaps using it stop immediately and Zapier will ask to reconnect."
                        confirmText="Revoke key"
                        destructive
                        onConfirm={() => onRevoke(zapierKey)}
                    />
                </div>
            )}
        </li>
    );
};

interface ZapierKeyListProps {
    keys: ZapierKey[];
    showOwner: boolean;
    onRotate?: (key: ZapierKey) => Promise<(() => void) | void>;
    onRevoke: (key: ZapierKey) => Promise<void>;
    emptyText: string;
}

export const ZapierKeyList = ({
    keys,
    showOwner,
    onRotate,
    onRevoke,
    emptyText,
}: ZapierKeyListProps) =>
    keys.length === 0 ? (
        <p className="rounded-lg border border-dashed border-borderColor dark:border-darkBorder px-3 py-4 text-center text-xs text-subTextColor dark:text-darkTextSecondary">
            {emptyText}
        </p>
    ) : (
        <ul className="space-y-2">
            {keys.map((key) => (
                <KeyRow
                    key={key.id}
                    zapierKey={key}
                    showOwner={showOwner}
                    onRotate={onRotate}
                    onRevoke={onRevoke}
                />
            ))}
        </ul>
    );

/* ---------------- "Your keys" ---------------- */

interface ZapierYourKeysProps {
    /** The viewer's own keys (revoked ones too while "Show revoked" is on). */
    keys: ZapierKey[];
    plan: ZapierPlanState;
    /** Management roles can open Billing; others get no link to it. */
    canOpenBilling: boolean;
    /** Re-read keys and zaps after a write. */
    onChanged: () => void;
    /** Rendered next to the title (the "Show revoked" switch). */
    toolbar?: ReactNode;
}

/**
 * The viewer's own keys with create (§3.1), rotate (§3.2) and revoke (§3.3),
 * and the one-time reveal both create and rotate end in. The plain key lives
 * only in `revealed`, set back to null as the reveal closes.
 */
export const ZapierYourKeys = ({
    keys,
    plan,
    canOpenBilling,
    onChanged,
    toolbar,
}: ZapierYourKeysProps) => {
    const [createOpen, setCreateOpen] = useState(false);
    const [revealed, setRevealed] = useState<RevealedKey | null>(null);
    /** §5: an employee/PM learns the plan refuses Zapier only from the API. */
    const [planRefusal, setPlanRefusal] = useState<string | null>(null);

    const activeCount = keys.filter((key) => key.revoked_at === null).length;
    const atCap = activeCount >= MAX_ACTIVE_KEYS;
    const planAllows = plan.kind === "ok" || plan.kind === "unknown";

    const rotate = async (key: ZapierKey) => {
        try {
            const res = await rotateZapierKey(key.id);
            if (res?.success && res.data?.key) {
                const next = toRevealed(res.data, true);
                onChanged();
                return () => setRevealed(next);
            }
            if (isRefusal(res?.statusCode) && res?.message) {
                setPlanRefusal(res.message);
            }
            toast.error(res?.message || "Could not rotate the key.");
        } catch (error) {
            toast.error(actionErrorMessage(error, "Could not rotate the key."));
        }
        // 409 / already revoked: the row changed elsewhere (§6)
        onChanged();
    };

    const createButton = (
        <Button
            size="sm"
            className="gap-1.5"
            onClick={() => setCreateOpen(true)}
            disabled={atCap}
        >
            <Plus className="h-3.5 w-3.5" />
            Create Zapier key
        </Button>
    );

    return (
        <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-subTextColor dark:text-darkTextSecondary" />
                    <p className="text-sm font-medium text-headingTextColor dark:text-darkTextPrimary">
                        Your keys
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    {toolbar}
                    {planAllows &&
                        !planRefusal &&
                        (atCap ? (
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    {/* a disabled button gets no pointer events */}
                                    <span tabIndex={0}>{createButton}</span>
                                </TooltipTrigger>
                                <TooltipContent>
                                    You have {MAX_ACTIVE_KEYS} active keys. Revoke one to
                                    create another.
                                </TooltipContent>
                            </Tooltip>
                        ) : (
                            createButton
                        ))}
                </div>
            </div>

            {planRefusal && (
                <p className="mt-3 rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 px-3 py-2.5 text-xs text-amber-800 dark:text-amber-200">
                    {planRefusal}
                </p>
            )}
            {!planRefusal && plan.kind === "not_in_plan" && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-borderColor dark:border-darkBorder bg-bgSecondary/40 dark:bg-darkPrimaryBg/40 px-3 py-2.5">
                    <p className="text-xs text-subTextColor dark:text-darkTextSecondary">
                        Zapier is not included in your current plan.
                    </p>
                    {canOpenBilling && (
                        <Button asChild size="sm">
                            <Link href={BILLING_PATH}>View plans</Link>
                        </Button>
                    )}
                </div>
            )}
            {!planRefusal && plan.kind === "blocked" && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-borderColor dark:border-darkBorder bg-bgSecondary/40 dark:bg-darkPrimaryBg/40 px-3 py-2.5">
                    <p className="text-xs text-subTextColor dark:text-darkTextSecondary">
                        New keys can be created once billing is settled.
                    </p>
                    {canOpenBilling && (
                        <Button asChild size="sm" variant="outline2">
                            <Link href={BILLING_PATH}>Go to Billing</Link>
                        </Button>
                    )}
                </div>
            )}

            <div className="mt-3">
                <ZapierKeyList
                    keys={keys}
                    showOwner={false}
                    // a lapsed plan refuses rotation; revoking always works (§5)
                    onRotate={planAllows ? rotate : undefined}
                    onRevoke={(key) => revokeKeyWithToast(key, onChanged)}
                    emptyText={
                        planAllows && !planRefusal
                            ? "You have no Zapier keys yet. Create one, then paste it into Zapier."
                            : "You have no Zapier keys."
                    }
                />
            </div>

            {createOpen && (
                <CreateKeyDialog
                    open
                    onOpenChange={setCreateOpen}
                    onCreated={(data) => {
                        setCreateOpen(false);
                        setRevealed(toRevealed(data, false));
                        onChanged();
                    }}
                    onPlanRefused={(message) => {
                        setCreateOpen(false);
                        setPlanRefusal(message);
                    }}
                />
            )}
            <RevealKeyDialog revealed={revealed} onClose={() => setRevealed(null)} />
        </div>
    );
};
