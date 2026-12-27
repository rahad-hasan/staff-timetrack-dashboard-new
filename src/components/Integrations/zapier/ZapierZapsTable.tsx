"use client";

import { useViewerTimeZone } from "@/components/Common/ViewerTimeZone";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatInstant } from "@/lib/timezone";
import { cn } from "@/lib/utils";
import type { ZapierSubscription } from "@/types/zapier";
import { formatDistanceToNow } from "date-fns";
import { ChevronLeft, ChevronRight, Zap } from "lucide-react";
import { useEffect } from "react";
import type { LiveRead } from "./useZapierData";
import { END_REASON_LABELS, EVENT_LABELS } from "./zapierCopy";

const chip =
    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap";

/** §2.6 — Healthy / Failing (n) for a live row, the end reason for an ended one. */
const Health = ({ row }: { row: ZapierSubscription }) => {
    if (row.ended_at) {
        return (
            <span
                className={cn(
                    chip,
                    "border-gray-200 dark:border-darkBorder bg-gray-100 dark:bg-darkBorder/40 text-gray-600 dark:text-darkTextSecondary",
                )}
            >
                {(row.end_reason && END_REASON_LABELS[row.end_reason]) || "Ended"}
            </span>
        );
    }
    if (row.consecutive_failures === 0) {
        return (
            <span
                className={cn(
                    chip,
                    "border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
                )}
            >
                Healthy
            </span>
        );
    }
    const detail = [
        row.last_status ? `HTTP ${row.last_status}` : "No response",
        row.last_error,
    ]
        .filter(Boolean)
        .join(": ");
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <button
                    type="button"
                    className={cn(
                        chip,
                        "cursor-help border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300",
                    )}
                >
                    Failing ({row.consecutive_failures})
                </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs break-words">{detail}</TooltipContent>
        </Tooltip>
    );
};

interface ZapierZapsTableProps {
    title: string;
    read: LiveRead<ZapierSubscription[]>;
    /** Admin: each row names the connection's owner. */
    showOwner: boolean;
    includeEnded: boolean;
    onIncludeEndedChange: (value: boolean) => void;
    page: number;
    onPageChange: (page: number) => void;
}

/**
 * Connected zaps (§2.6): the instant-trigger subscriptions Zapier made with a
 * key. Polled triggers never subscribe, so they are never listed (§7.6).
 */
const ZapierZapsTable = ({
    title,
    read,
    showOwner,
    includeEnded,
    onIncludeEndedChange,
    page,
    onPageChange,
}: ZapierZapsTableProps) => {
    const zone = useViewerTimeZone();
    const rows = read.response?.data ?? [];
    const meta = read.response?.meta;
    const totalPages = Math.max(1, Number(meta?.totalPages) || 1);

    // rows ended or connections ended elsewhere can leave this page past the end
    useEffect(() => {
        if (read.response && page > totalPages) onPageChange(totalPages);
    }, [read.response, page, totalPages, onPageChange]);

    return (
        <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-subTextColor dark:text-darkTextSecondary" />
                    <p className="text-sm font-medium text-headingTextColor dark:text-darkTextPrimary">
                        {title}
                    </p>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-subTextColor dark:text-darkTextSecondary">
                    <Switch
                        checked={includeEnded}
                        onCheckedChange={onIncludeEndedChange}
                        aria-label="Show ended zaps"
                    />
                    Show ended
                </label>
            </div>

            <div className="mt-3">
                {read.loading && !read.response ? (
                    <div className="space-y-2 animate-pulse">
                        <div className="h-10 rounded-lg bg-gray-200 dark:bg-gray-700" />
                        <div className="h-10 rounded-lg bg-gray-200 dark:bg-gray-700" />
                    </div>
                ) : read.error && !read.response ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 dark:border-red-500/30 bg-red-50/70 dark:bg-red-500/10 px-3 py-2.5 text-xs text-red-700 dark:text-red-300">
                        {read.error}
                        <Button variant="outline2" size="sm" onClick={() => void read.refetch()}>
                            Try again
                        </Button>
                    </div>
                ) : rows.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-borderColor dark:border-darkBorder px-3 py-4 text-center text-xs text-subTextColor dark:text-darkTextSecondary">
                        {includeEnded
                            ? "No instant-trigger zaps yet."
                            : "No instant-trigger zaps are on. Zaps on time entries, check-ins or new members never show here: Zapier checks those every few minutes instead."}
                    </p>
                ) : (
                    <div
                        className={cn(
                            "overflow-x-auto rounded-lg border border-borderColor dark:border-darkBorder",
                            read.loading && "opacity-60",
                        )}
                    >
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Trigger</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Last delivery</TableHead>
                                    <TableHead>Turned on</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rows.map((row) => (
                                    <TableRow
                                        key={row.id}
                                        className={cn(row.ended_at && "opacity-60")}
                                    >
                                        <TableCell className="min-w-44">
                                            <p className="text-sm font-medium text-headingTextColor dark:text-darkTextPrimary">
                                                {EVENT_LABELS[row.event] ?? row.event}
                                            </p>
                                            <p className="text-[11px] text-subTextColor dark:text-darkTextSecondary">
                                                {row.key.label}
                                                {showOwner && row.key.owner?.name
                                                    ? ` · ${row.key.owner.name}`
                                                    : ""}
                                            </p>
                                        </TableCell>
                                        <TableCell>
                                            <Health row={row} />
                                        </TableCell>
                                        <TableCell className="text-xs text-subTextColor dark:text-darkTextSecondary whitespace-nowrap">
                                            {row.last_delivery_at ? (
                                                <span
                                                    title={formatInstant(
                                                        row.last_delivery_at,
                                                        zone,
                                                        "MMM d, yyyy h:mm a",
                                                    )}
                                                >
                                                    {formatDistanceToNow(
                                                        new Date(row.last_delivery_at),
                                                        { addSuffix: true },
                                                    )}
                                                </span>
                                            ) : (
                                                "No deliveries yet"
                                            )}
                                        </TableCell>
                                        <TableCell className="text-xs text-subTextColor dark:text-darkTextSecondary whitespace-nowrap">
                                            {formatInstant(row.created_at, zone)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}

                {totalPages > 1 && (
                    <div className="mt-3 flex items-center justify-end gap-2 text-xs text-subTextColor dark:text-darkTextSecondary">
                        <span>
                            Page {Math.min(page, totalPages)} of {totalPages}
                        </span>
                        <Button
                            variant="outline2"
                            size="sm"
                            onClick={() => onPageChange(page - 1)}
                            disabled={page <= 1 || read.loading}
                            aria-label="Previous page"
                        >
                            <ChevronLeft className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                            variant="outline2"
                            size="sm"
                            onClick={() => onPageChange(page + 1)}
                            disabled={page >= totalPages || read.loading}
                            aria-label="Next page"
                        >
                            <ChevronRight className="h-3.5 w-3.5" />
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ZapierZapsTable;
