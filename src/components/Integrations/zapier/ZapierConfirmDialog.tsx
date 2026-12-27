"use client";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { unstable_rethrow } from "next/navigation";
import { ReactNode, useState } from "react";

interface ZapierConfirmDialogProps {
    trigger: ReactNode;
    title: string;
    description: string;
    confirmText: string;
    destructive?: boolean;
    /** The word the user must type before confirming (§3.4: `DISCONNECT`). */
    typeToConfirm?: string;
    /** Runs the action and shows its own result; the dialog then closes. */
    onConfirm: () => Promise<void>;
}

/** Common/ConfirmDialog with a typed word for the company-wide disconnect. */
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

    const armed = !typeToConfirm || typed.trim() === typeToConfirm;

    const handleConfirm = async () => {
        if (!armed || busy) return;
        setBusy(true);
        try {
            await onConfirm();
        } catch (error) {
            // onConfirm shows its own failures; what reaches here is Next's
            // control flow (a redirect to /session-expired or billing)
            unstable_rethrow(error);
        } finally {
            setBusy(false);
        }
        setOpen(false);
    };

    return (
        <AlertDialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (busy) return;
                setOpen(nextOpen);
                if (nextOpen) setTyped("");
            }}
        >
            <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
            <AlertDialogContent className="dark:bg-darkSecondaryBg">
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
