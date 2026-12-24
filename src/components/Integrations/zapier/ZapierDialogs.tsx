"use client";

import { createZapierKey } from "@/actions/integrations/zapierAction";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { actionErrorMessage } from "@/lib/actionErrors";
import type { ZapierRevealedKey } from "@/types/zapier";
import { AlertTriangle, Check, Copy, ExternalLink, Loader2 } from "lucide-react";
import { unstable_rethrow } from "next/navigation";
import { ReactNode, useRef, useState } from "react";
import {
    CONNECT_STEPS,
    LABEL_MAX,
    plural,
    ZAPIER_APP_URL,
} from "./zapierCopy";

/* ---------------- confirm (rotate, revoke, disconnect) ---------------- */

interface ZapierConfirmDialogProps {
    trigger: ReactNode;
    title: string;
    description: string;
    confirmText: string;
    destructive?: boolean;
    /** The word the user must type before confirming (§3.4: `DISCONNECT`). */
    typeToConfirm?: string;
    /**
     * Runs the action. It may return a callback for what comes next (the
     * reveal dialog after a rotation), which runs as this dialog closes so
     * the two never fight over focus.
     */
    onConfirm: () => Promise<(() => void) | void>;
}

/**
 * Common/ConfirmDialog closes a frame AFTER its action settles, so a dialog
 * the action opens (the one-time reveal) would mount under a closing alert
 * that then hands focus back to its trigger, outside the reveal. Here the
 * alert closes in the same render the next dialog opens in, and skips that
 * focus return when something follows it.
 */
export const ZapierConfirmDialog = ({
    trigger,
    title,
    description,
    confirmText,
    destructive = false,
    typeToConfirm,
    onConfirm,
}: ZapierConfirmDialogProps) => {
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [typed, setTyped] = useState("");
    const handedOffRef = useRef(false);

    const armed = !typeToConfirm || typed.trim() === typeToConfirm;

    const handleConfirm = async () => {
        if (!armed || busy) return;
        setBusy(true);
        let next: (() => void) | void = undefined;
        try {
            next = await onConfirm();
        } catch (error) {
            // onConfirm shows its own failures; what reaches here is Next's
            // control flow (a redirect to /session-expired or billing)
            unstable_rethrow(error);
        } finally {
            setBusy(false);
        }
        handedOffRef.current = typeof next === "function";
        setOpen(false);
        if (typeof next === "function") next();
    };

    return (
        <AlertDialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (busy) return;
                setOpen(nextOpen);
                if (nextOpen) {
                    setTyped("");
                    handedOffRef.current = false;
                }
            }}
        >
            <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
            <AlertDialogContent
                className="dark:bg-darkSecondaryBg"
                onCloseAutoFocus={(event) => {
                    if (handedOffRef.current) event.preventDefault();
                }}
            >
                <AlertDialogHeader>
                    <AlertDialogTitle>{title}</AlertDialogTitle>
                    <AlertDialogDescription>{description}</AlertDialogDescription>
                </AlertDialogHeader>

                {typeToConfirm && (
                    <div className="space-y-1.5">
                        <Label
                            htmlFor="zapier-type-to-confirm"
                            className="text-xs text-subTextColor dark:text-darkTextSecondary"
                        >
                            Type <span className="font-mono font-semibold">{typeToConfirm}</span>{" "}
                            to confirm
                        </Label>
                        <Input
                            id="zapier-type-to-confirm"
                            value={typed}
                            onChange={(event) => setTyped(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                    event.preventDefault();
                                    void handleConfirm();
                                }
                            }}
                            autoComplete="off"
                            spellCheck={false}
                            disabled={busy}
                        />
                    </div>
                )}

                <AlertDialogFooter>
                    <AlertDialogCancel className="dark:border-primary" disabled={busy}>
                        Cancel
                    </AlertDialogCancel>
                    <Button
                        variant={destructive ? "destructive" : "default"}
                        onClick={() => void handleConfirm()}
                        disabled={!armed || busy}
                        className="gap-2"
                    >
                        {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        {confirmText}
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
};

/* ---------------- create ---------------- */

interface CreateKeyDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreated: (key: ZapierRevealedKey) => void;
    /** A 402/403 (§5): the plan or the billing state refuses Zapier. */
    onPlanRefused: (message: string) => void;
}

/** §3.1 step 1 — the label form. Mount it only while open, so each open starts empty. */
export const CreateKeyDialog = ({
    open,
    onOpenChange,
    onCreated,
    onPlanRefused,
}: CreateKeyDialogProps) => {
    const [label, setLabel] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const trimmed = label.trim();

    const submit = async () => {
        if (!trimmed || busy) return;
        setBusy(true);
        setError(null);
        try {
            const res = await createZapierKey(trimmed);
            if (res?.success && res.data?.key) {
                onCreated(res.data);
                return;
            }
            if (res?.statusCode === 402 || res?.statusCode === 403) {
                onPlanRefused(res.message || "Zapier is not available for your company.");
                return;
            }
            setError(
                res?.errorMessages?.[0]?.message ||
                    res?.message ||
                    "Could not create the key. Try again.",
            );
        } catch (caught) {
            setError(actionErrorMessage(caught, "Could not create the key. Try again."));
        } finally {
            setBusy(false);
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (!busy) onOpenChange(nextOpen);
            }}
        >
            <DialogContent className="sm:max-w-md dark:bg-darkSecondaryBg">
                <DialogHeader>
                    <DialogTitle>Create Zapier key</DialogTitle>
                    <DialogDescription>
                        Name it after the Zap or team that will use it, so you can tell
                        your keys apart later.
                    </DialogDescription>
                </DialogHeader>
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        void submit();
                    }}
                    className="space-y-4"
                >
                    <div className="space-y-1.5">
                        <Label htmlFor="zapier-key-label">Label</Label>
                        <Input
                            id="zapier-key-label"
                            value={label}
                            onChange={(event) => {
                                setLabel(event.target.value.slice(0, LABEL_MAX));
                                setError(null);
                            }}
                            maxLength={LABEL_MAX}
                            placeholder="e.g. Zapier — Sales pipeline"
                            autoComplete="off"
                            autoFocus
                            disabled={busy}
                            aria-invalid={error ? true : undefined}
                            aria-describedby="zapier-key-label-help"
                        />
                        <div
                            id="zapier-key-label-help"
                            className="flex items-start justify-between gap-3 text-xs"
                        >
                            <span className="text-red-600 dark:text-red-400" role="alert">
                                {error}
                            </span>
                            <span className="shrink-0 tabular-nums text-subTextColor dark:text-darkTextSecondary">
                                {label.length}/{LABEL_MAX}
                            </span>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline2"
                            onClick={() => onOpenChange(false)}
                            disabled={busy}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={!trimmed || busy} className="gap-2">
                            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            Create key
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

/* ---------------- one-time reveal ---------------- */

/** What the reveal dialog needs — the only place the plain key lives. */
export interface RevealedKey {
    key: string;
    label: string;
    rotated: boolean;
    instantTriggersEnded: number;
}

export const toRevealed = (
    data: ZapierRevealedKey,
    rotated: boolean,
): RevealedKey => ({
    key: data.key,
    label: data.label,
    rotated,
    instantTriggersEnded: data.instant_triggers_ended ?? 0,
});

interface RevealKeyDialogProps {
    revealed: RevealedKey | null;
    /** Drops the key: the parent sets its state back to null (§3.1 step 3). */
    onClose: () => void;
}

/**
 * §3.1 step 2 — the key, once. Closing takes an explicit "I've copied it";
 * Esc or a click outside asks first, because the key cannot be shown again.
 */
export const RevealKeyDialog = ({ revealed, onClose }: RevealKeyDialogProps) => {
    const [copied, setCopied] = useState(false);
    const [copyFailed, setCopyFailed] = useState(false);
    const [confirmingClose, setConfirmingClose] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const close = () => {
        setCopied(false);
        setCopyFailed(false);
        setConfirmingClose(false);
        onClose();
    };

    const selectKey = () => {
        inputRef.current?.focus();
        inputRef.current?.select();
    };

    const copy = async () => {
        if (!revealed) return;
        try {
            if (!navigator.clipboard?.writeText) throw new Error("unavailable");
            await navigator.clipboard.writeText(revealed.key);
            setCopied(true);
            setCopyFailed(false);
        } catch {
            // not a secure context, or permission refused: copy by hand
            setCopyFailed(true);
            selectKey();
        }
    };

    const askBeforeClosing = (event: Event) => {
        event.preventDefault();
        setConfirmingClose(true);
    };

    return (
        <Dialog
            open={revealed !== null}
            onOpenChange={(nextOpen) => {
                if (!nextOpen) setConfirmingClose(true);
            }}
        >
            <DialogContent
                showCloseButton={false}
                onEscapeKeyDown={askBeforeClosing}
                onInteractOutside={askBeforeClosing}
                className="sm:max-w-lg dark:bg-darkSecondaryBg"
            >
                <DialogHeader>
                    <DialogTitle>
                        {revealed?.rotated ? "Your new key" : "Your Zapier key"}
                    </DialogTitle>
                    <DialogDescription>
                        {revealed?.label}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-3">
                    <div className="flex items-center gap-2">
                        <Input
                            ref={inputRef}
                            readOnly
                            value={revealed?.key ?? ""}
                            onFocus={(event) => event.currentTarget.select()}
                            className="font-mono text-xs"
                            aria-label="Zapier API key"
                            autoComplete="off"
                            spellCheck={false}
                        />
                        <Button
                            type="button"
                            variant="outline2"
                            onClick={() => void copy()}
                            className="gap-1.5 shrink-0"
                        >
                            {copied ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                                <Copy className="h-3.5 w-3.5" />
                            )}
                            {copied ? "Copied" : "Copy"}
                        </Button>
                    </div>
                    {copyFailed && (
                        <p className="text-xs text-subTextColor dark:text-darkTextSecondary">
                            Your browser blocked copying. The key is selected: press
                            Ctrl+C (⌘C on a Mac).
                        </p>
                    )}

                    <p className="flex items-start gap-1.5 rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 px-3 py-2.5 text-xs text-amber-800 dark:text-amber-200">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-px" />
                        This key will not be shown again. Store it in Zapier now.
                    </p>

                    {revealed && revealed.instantTriggersEnded > 0 && (
                        <p className="rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 px-3 py-2.5 text-xs text-amber-800 dark:text-amber-200">
                            {plural(revealed.instantTriggersEnded, "instant trigger")}{" "}
                            {revealed.instantTriggersEnded === 1 ? "was" : "were"} turned
                            off. After you reconnect, turn each of those Zaps off and on
                            again in Zapier so they subscribe with the new key.
                        </p>
                    )}

                    <p className="text-xs text-subTextColor dark:text-darkTextSecondary">
                        {revealed?.rotated
                            ? "In Zapier, open the Staff Time Tracker connection, reconnect it, and paste this key."
                            : CONNECT_STEPS.replace("your key", "this key")}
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
                    </p>
                </div>

                {confirmingClose ? (
                    <div className="rounded-lg border border-red-200 dark:border-red-500/30 bg-red-50/70 dark:bg-red-500/10 p-3">
                        <p className="text-sm font-medium text-red-700 dark:text-red-300">
                            Close without the key?
                        </p>
                        <p className="mt-0.5 text-xs text-red-700/90 dark:text-red-300/90">
                            You can&apos;t see it again. If you haven&apos;t stored it,
                            you&apos;ll need a new key.
                        </p>
                        <div className="mt-3 flex flex-wrap justify-end gap-2">
                            <Button
                                size="sm"
                                variant="outline2"
                                onClick={() => setConfirmingClose(false)}
                            >
                                Keep it open
                            </Button>
                            <Button size="sm" variant="destructive" onClick={close}>
                                Close anyway
                            </Button>
                        </div>
                    </div>
                ) : (
                    <DialogFooter>
                        <Button onClick={close} className="gap-1.5">
                            <Check className="h-3.5 w-3.5" />
                            I&apos;ve copied it
                        </Button>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    );
};
