"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { formatInTimeZone } from "date-fns-tz";
import { ChevronRight, FolderKanban, ListTodo, Loader2 } from "lucide-react";
import { useViewerTimeZone } from "@/components/Common/ViewerTimeZone";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { readLiveJson } from "@/lib/readLiveJson";
import { cn } from "@/lib/utils";
import type { IMeta } from "@/types/type";

/** Also the last segment of its URL (src/app/api/members/[id]/[list]/route.ts). */
export type MemberWorkList = "projects" | "pending-tasks";

type Status = "pending" | "processing" | "complete" | "cancelled";
type Priority = "low" | "medium" | "high";

interface MemberProject {
    id: number;
    name: string;
    status: Status;
    deadline: string;
}

interface MemberTask {
    id: number;
    name: string;
    priority: Priority | null;
    deadline: string | null;
    project: { id: number; name: string };
}

const COPY = {
    projects: {
        title: "Projects",
        describe: (name: string) => `Projects assigned to ${name}.`,
        empty: "No projects assigned yet",
        icon: FolderKanban,
    },
    "pending-tasks": {
        title: "Pending Tasks",
        describe: (name: string) => `Tasks ${name} has not started yet.`,
        empty: "No pending tasks",
        icon: ListTodo,
    },
} as const;

const BADGE_TONE: Record<Status | Priority, string> = {
    pending: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
    processing: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
    complete: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    cancelled: "bg-red-500/10 text-red-700 dark:text-red-300",
    low: "bg-slate-500/10 text-slate-600 dark:text-slate-300",
    medium: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
    high: "bg-red-500/10 text-red-700 dark:text-red-300",
};

const Badge = ({ value }: { value: Status | Priority }) => (
    <span
        className={cn(
            "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize",
            BADGE_TONE[value],
        )}
    >
        {value}
    </span>
);

/** "Due Dec 20, 2026" in the viewer's zone; red once that day has passed on work still open. */
const Deadline = ({ date, open }: { date: string | null; open: boolean }) => {
    const timeZone = useViewerTimeZone();
    if (!date) return <span>No deadline</span>;

    // Whole days: a deadline is stored as the start of its day, which is not
    // over until the day is.
    const dayOf = (instant: string | Date) =>
        formatInTimeZone(instant, timeZone, "yyyy-MM-dd");
    const overdue = open && dayOf(date) < dayOf(new Date());

    return (
        <span className={cn(overdue && "font-medium text-red-600 dark:text-red-400")}>
            {overdue ? "Was due" : "Due"}{" "}
            {formatInTimeZone(date, timeZone, "MMM d, yyyy")}
        </span>
    );
};

const ROW = "flex items-center gap-3 rounded-[12px] bg-bgSecondary px-4 py-3 dark:bg-darkPrimaryBg";
const NAME = "truncate text-sm font-semibold text-headingTextColor dark:text-darkTextPrimary";
const DETAIL = "mt-0.5 truncate text-xs text-subTextColor dark:text-darkTextSecondary";

const ProjectRow = ({ project }: { project: MemberProject }) => (
    // No prefetch: a list of 20 would load 20 project pages nobody asked for.
    <Link
        href={`/project-management/projects/${project.id}`}
        prefetch={false}
        className={cn(
            ROW,
            "group outline-none transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary dark:hover:bg-primary/15",
        )}
    >
        <div className="min-w-0 flex-1">
            <p className={NAME} title={project.name}>{project.name}</p>
            <p className={DETAIL}>
                <Deadline
                    date={project.deadline}
                    open={project.status === "pending" || project.status === "processing"}
                />
            </p>
        </div>
        <Badge value={project.status} />
        <ChevronRight className="size-4 shrink-0 text-subTextColor transition-transform group-hover:translate-x-0.5 dark:text-darkTextSecondary" />
    </Link>
);

const TaskRow = ({ task }: { task: MemberTask }) => (
    <div className={ROW}>
        <div className="min-w-0 flex-1">
            <p className={NAME} title={task.name}>{task.name}</p>
            <p className={DETAIL}>
                <Deadline date={task.deadline} open /> · {task.project.name}
            </p>
        </div>
        {task.priority && <Badge value={task.priority} />}
    </div>
);

/** Reads the list a page at a time; leaving it cancels the request in flight. */
function useMemberWork<Row extends { id: number }>(list: MemberWorkList, memberId: number) {
    const [rows, setRows] = useState<Row[]>([]);
    const [meta, setMeta] = useState<IMeta | null>(null);
    const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
    // A new object reads its page, so asking for the same one again retries it.
    const [request, setRequest] = useState({ page: 1 });

    useEffect(() => {
        const { page } = request;
        const controller = new AbortController();
        setState("loading");

        readLiveJson<Row[]>(`/api/members/${memberId}/${list}`, {
            query: { page },
            signal: controller.signal,
        }).then((res) => {
            if (controller.signal.aborted) return;
            if (!res?.success || !Array.isArray(res.data)) {
                setState("failed");
                return;
            }
            const loaded = res.data;
            // Work added or finished between two pages shifts the rows, and
            // one can come back twice.
            setRows((prev) => {
                if (page === 1) return loaded;
                const known = new Set(prev.map((row) => row.id));
                return [...prev, ...loaded.filter((row) => !known.has(row.id))];
            });
            setMeta(res.meta ?? null);
            setState("ready");
        });

        return () => controller.abort();
    }, [list, memberId, request]);

    return {
        rows,
        state,
        hasMore: meta !== null && meta.page < meta.totalPages,
        loadMore: () => setRequest(({ page }) => ({ page: page + 1 })),
        retry: () => setRequest(({ page }) => ({ page })),
    };
}

const Placeholder = ({ children }: { children: ReactNode }) => (
    <div className="flex flex-col items-center justify-center gap-3 py-8 text-center text-sm text-subTextColor dark:text-darkTextSecondary">
        {children}
    </div>
);

interface MemberWorkProps {
    list: MemberWorkList;
    memberId: number;
    /** The page's count: the dialog opens about as tall as the list will be. */
    count: number;
}

/** Enough to fill the dialog; a longer list scrolls. */
const SKELETON_ROWS = 6;

const MemberWork = ({ list, memberId, count }: MemberWorkProps) => {
    const { rows, state, hasMore, loadMore, retry } =
        useMemberWork<MemberProject | MemberTask>(list, memberId);
    const { empty, icon: Icon } = COPY[list];

    if (rows.length === 0) {
        if (state === "loading") {
            return (
                <div role="status" aria-label="Loading" className="space-y-3">
                    {Array.from({ length: Math.min(Math.max(count, 1), SKELETON_ROWS) }, (_, row) => (
                        <div
                            key={row}
                            className="h-[62px] animate-pulse rounded-[12px] bg-slate-200 dark:bg-gray-700"
                        />
                    ))}
                </div>
            );
        }
        if (state === "ready") {
            return (
                <Placeholder>
                    <Icon className="size-8 opacity-50" />
                    {empty}
                </Placeholder>
            );
        }
        return (
            <Placeholder>
                <span role="alert">Couldn&apos;t load the list.</span>
                <Button type="button" variant="outline2" onClick={retry}>
                    Try again
                </Button>
            </Placeholder>
        );
    }

    return (
        <div className="-mr-2 max-h-[60vh] overflow-y-auto pr-2">
            <ul className="space-y-3">
                {rows.map((row) => (
                    <li key={row.id}>
                        {"project" in row ? <TaskRow task={row} /> : <ProjectRow project={row} />}
                    </li>
                ))}
            </ul>

            {state === "failed" ? (
                <div className="mt-4 flex items-center justify-center gap-3 text-sm text-subTextColor dark:text-darkTextSecondary">
                    <span role="alert">Couldn&apos;t load more.</span>
                    <Button type="button" variant="outline2" onClick={retry}>
                        Try again
                    </Button>
                </div>
            ) : hasMore ? (
                <div className="mt-4 flex justify-center">
                    <Button
                        type="button"
                        variant="outline2"
                        disabled={state === "loading"}
                        onClick={loadMore}
                    >
                        {state === "loading" && <Loader2 className="size-4 animate-spin" />}
                        Load more
                    </Button>
                </div>
            ) : null}
        </div>
    );
};

/**
 * One of a member's counts, opening the list behind it.
 *
 * `children` is the count's own button. Radix mounts the dialog's content only
 * while it is open, so nothing is read with the page: every open reads the
 * list afresh, and closing cancels the read.
 */
const MemberWorkDialog = ({
    list,
    memberId,
    memberName,
    count,
    children,
}: MemberWorkProps & { memberName: string; children: ReactNode }) => {
    const { title, describe } = COPY[list];

    return (
        <Dialog>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="border-borderColor sm:max-w-[560px] dark:bg-darkSecondaryBg">
                <DialogHeader className="pr-6">
                    <DialogTitle className="text-headingTextColor dark:text-darkTextPrimary">
                        {title}
                    </DialogTitle>
                    <DialogDescription className="break-words">
                        {describe(memberName)}
                    </DialogDescription>
                </DialogHeader>
                <MemberWork list={list} memberId={memberId} count={count} />
            </DialogContent>
        </Dialog>
    );
};

export default MemberWorkDialog;
