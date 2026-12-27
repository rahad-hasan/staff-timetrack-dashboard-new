"use client";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { Check, Unlink } from "lucide-react";

/**
 * §4 — "Connected" when at least one connection is active. Never from
 * `active_zaps`: polled triggers use a connection without subscribing.
 */
export const ZapierStatusChip = ({ connected }: { connected: boolean }) => {
    const Icon = connected ? Check : Unlink;
    return (
        <span
            className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                connected
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30"
                    : "bg-gray-100 text-gray-600 border-gray-200 dark:bg-darkBorder/40 dark:text-darkTextSecondary dark:border-darkBorder",
            )}
        >
            <Icon className="h-3 w-3" />
            {connected ? "Connected" : "Not connected"}
        </span>
    );
};

/** Connections stay listed and can be ended while the plan refuses Zapier. */
export const PausedBanner = ({ reason }: { reason: string }) => (
    <p className="rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 px-3 py-2.5 text-xs text-amber-800 dark:text-amber-200">
        Zapier is paused for your company: {reason}. Your Zaps resume automatically
        when the plan allows Zapier again.
    </p>
);

export const ShowEndedSwitch = ({
    checked,
    onCheckedChange,
}: {
    checked: boolean;
    onCheckedChange: (value: boolean) => void;
}) => (
    <label className="flex cursor-pointer items-center gap-2 text-xs text-subTextColor dark:text-darkTextSecondary">
        <Switch
            checked={checked}
            onCheckedChange={onCheckedChange}
            aria-label="Show ended connections"
        />
        Show ended
    </label>
);

export const ConnectionsSkeleton = () => (
    <div className="space-y-2 animate-pulse">
        <div className="h-16 rounded-lg bg-gray-200 dark:bg-gray-700" />
        <div className="h-16 rounded-lg bg-gray-200 dark:bg-gray-700" />
    </div>
);

export const LoadError = ({
    message,
    onRetry,
}: {
    message: string;
    onRetry: () => void;
}) => (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 dark:border-red-500/30 bg-red-50/70 dark:bg-red-500/10 px-3 py-2.5 text-xs text-red-700 dark:text-red-300">
        {message}
        <Button variant="outline2" size="sm" onClick={onRetry}>
            Try again
        </Button>
    </div>
);
