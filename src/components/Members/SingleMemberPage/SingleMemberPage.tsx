/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { formatInTimeZone } from "date-fns-tz";
import { useViewerTimeZone } from "@/components/Common/ViewerTimeZone";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
    ArrowLeft,
    BadgeCheck,
    BriefcaseBusiness,
    CalendarDays,
    Check,
    ChevronRight,
    ChevronsUpDown,
    Clock3,
    FolderKanban,
    Globe2,
    Link2,
    Mail,
    MapPin,
    Save,
    Shield,
    ShieldCheck,
    Sparkles,
    UserRound,
} from "lucide-react";

import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import PhoneNumberField from "@/components/Common/PhoneNumberField";
import { singleMemberSchema } from "@/zod/phoneSchemas";
import { editMember } from "@/actions/members/action";
import { actionErrorMessage } from "@/lib/actionErrors";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { popularTimeZoneList } from "@/utils/TimeZoneList";
import { LazyCalendarForDOB, warmCalendarForDOB } from "@/components/ui/lazy-calendar";
import { useLogInUserStore } from "@/store/logInUserStore";
import { EmploymentStatus } from "@/types/type";
import MemberWorkDialog from "./MemberWorkDialog";
import {
    IDLE_TIME_POLICY_OPTIONS,
    IdleTimePolicy,
    idleTimePolicyDescription,
    idleTimePolicyLabel,
} from "@/lib/idleTimePolicy";

// The member's own idle settings. "inherit" / "" = follow the organization
// (sent as null, which clears the override on the API).
type MemberIdlePolicy = IdleTimePolicy | "inherit";

/** "" → null (follow the organization), 1–60 whole → n, anything else → undefined (invalid). */
const parseIdleMinutes = (raw: string): number | null | undefined => {
    const trimmed = raw.trim();
    if (trimmed === "") return null;
    const n = Number(trimmed);
    return Number.isInteger(n) && n >= 1 && n <= 60 ? n : undefined;
};

// A count that opens the list behind it (MemberWorkDialog).
const workTileClass =
    "group w-full cursor-pointer text-left outline-none transition-colors hover:border-primary/40 hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary dark:hover:border-primary/40 dark:hover:bg-primary/15";
const workTileArrowClass =
    "size-4 shrink-0 text-subTextColor transition-transform group-hover:translate-x-0.5 group-hover:text-primary dark:text-darkTextSecondary";

const SingleMemberPage = ({
    data,
}: {
    data: any;
}) => {
    const timeZone = useViewerTimeZone();
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const logInUserData = useLogInUserStore((state) => state.logInUserData);

    const [switches, setSwitches] = useState({
        is_active: data?.is_active,
        url_tracking: data?.url_tracking,
    });

    const orgIdleMinutes: number = data?.company?.idle_minutes_limit ?? 10;
    const orgIdlePolicy: IdleTimePolicy = data?.company?.idle_time_policy ?? "prompt";
    const [idle, setIdle] = useState<{ minutes: string; policy: MemberIdlePolicy }>({
        minutes:
            typeof data?.idle_minutes_limit === "number"
                ? String(data.idle_minutes_limit)
                : "",
        policy: (data?.idle_time_policy as IdleTimePolicy | null) ?? "inherit",
    });
    const idleMinutesInvalid = parseIdleMinutes(idle.minutes) === undefined;
    const effectiveIdlePolicy: IdleTimePolicy =
        idle.policy === "inherit" ? orgIdlePolicy : idle.policy;

    const genderOptions = ["male", "female", "other"] as const;
    const employmentStatusOptions: Array<{
        value: EmploymentStatus;
        label: string;
    }> = [
            { value: "probation", label: "Probation" },
            { value: "permanent", label: "Permanent" },
        ];

    const formatDateOnly = (d: Date) => {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${y}-${m}-${day}`;
    };

    const parseBirthDay = (raw: string | Date | null | undefined): string => {
        if (!raw) return "";
        if (typeof raw === "string") {
            const match = raw.match(/^(\d{4}-\d{2}-\d{2})/);
            if (match) return match[1];
        }
        const d = raw instanceof Date ? raw : new Date(raw);
        if (isNaN(d.getTime())) return "";
        return formatDateOnly(d);
    };

    const formatDateLabel = (raw?: string | null) => {
        if (!raw) return "N/A";
        const d = new Date(raw);
        if (isNaN(d.getTime())) return "N/A";
        // In the viewer's zone, identical on the server and in the browser:
        // toLocaleDateString used the runtime's zone on each side, so the
        // server HTML and hydration could disagree on the day.
        return formatInTimeZone(d, timeZone, "MMM d, yyyy");
    };

    const initialBirthDay = parseBirthDay(data?.birth_day);
    const [dobOpen, setDobOpen] = useState(false);
    const [dobDate, setDobDate] = useState<Date | undefined>(
        initialBirthDay ? new Date(`${initialBirthDay}T00:00:00`) : undefined,
    );

    const form = useForm<z.infer<typeof singleMemberSchema>>({
        resolver: zodResolver(singleMemberSchema),
        defaultValues: {
            name: data?.name || "",
            email: data?.email || "",
            phone: data?.phone || "",
            role: data?.role || "",
            status: (data?.status as EmploymentStatus | undefined) ?? undefined,
            time_zone: data?.time_zone || "",
            gender: (data?.gender as "male" | "female" | "other") || "male",
            birth_day: initialBirthDay,
        },
    });

    const totalProjects = data?.total_projects ?? data?.projects?.length ?? 0;
    const pendingTasks = data?.pending_tasks ?? 0;
    const memberName = data?.name || "this employee";
    const assignedSchedule = useMemo(
        () =>
            data?.scheduleAssigns?.find((item: any) => item?.schedule)?.schedule ?? null,
        [data?.scheduleAssigns],
    );

    const formatScheduleTime = (raw?: string | null) => {
        if (!raw) return "N/A";
        const match = raw.match(/T(\d{2}):(\d{2})/);
        if (!match) return "N/A";

        const hour = Number(match[1]);
        const minute = Number(match[2]);
        const period = hour >= 12 ? "PM" : "AM";
        const formattedHour = hour % 12 === 0 ? 12 : hour % 12;

        return `${formattedHour}:${String(minute).padStart(2, "0")} ${period}`;
    };

    const controlItems = [
        {
            key: "is_active" as const,
            label: "Active Account",
            hint: "Login and system access for this employee.",
            icon: BadgeCheck,
            enabledCaption: "Employee can sign in and use the workspace",
            disabledCaption: "Sign-in is blocked until this is turned back on",
        },
        {
            key: "url_tracking" as const,
            label: "URL and Apps",
            hint: "Website and app usage tracking on the desktop app.",
            icon: Link2,
            enabledCaption: "Visited sites and apps are recorded during work time",
            disabledCaption: "No website or app usage is collected",
        },
    ];

    const toggleControl = (key: (typeof controlItems)[number]["key"]) =>
        setSwitches((prev) => ({ ...prev, [key]: !prev[key] }));

    async function onSubmit(values: z.infer<typeof singleMemberSchema>) {
        setLoading(true);

        try {
            // const dirtyFields = form.formState.dirtyFields;

            // const payload: Record<string, any> = {};

            // // Form fields
            // Object.keys(dirtyFields).forEach((key) => {
            //     payload[key] = values[key as keyof typeof values];
            // });

            const payload: Record<string, any> = {};

            // Compare form values manually
            Object.entries(values).forEach(([key, value]) => {
                const originalValue = data?.[key];

                // normalize null/undefined
                const normalizedOriginal =
                    originalValue === null || originalValue === undefined
                        ? ""
                        : originalValue;

                const normalizedNew =
                    value === null || value === undefined
                        ? ""
                        : value;

                // compare values
                if (normalizedOriginal !== normalizedNew) {
                    // `phone` normalises "" to undefined in the schema, and
                    // JSON.stringify drops undefined keys — so clearing it has
                    // to be sent as an explicit empty string.
                    payload[key] =
                        key === "phone" && value === undefined ? "" : value;
                }
            });

            // Switch fields
            if (switches.is_active !== data?.is_active) {
                payload.is_active = Boolean(switches.is_active);
            }

            if (switches.url_tracking !== data?.url_tracking) {
                payload.url_tracking = Boolean(switches.url_tracking);
            }

            // Idle overrides: null clears one, so the member follows the
            // organization again.
            const idleMinutes = parseIdleMinutes(idle.minutes);
            if (idleMinutes === undefined) {
                toast.error(
                    "Idle minutes limit must be a whole number from 1 to 60, or empty to follow the organization",
                    {
                        style: {
                            backgroundColor: "#ef4444",
                            color: "white",
                            border: "none",
                        },
                    },
                );
                return;
            }
            if (idleMinutes !== (data?.idle_minutes_limit ?? null)) {
                payload.idle_minutes_limit = idleMinutes;
            }
            const idlePolicy = idle.policy === "inherit" ? null : idle.policy;
            if (idlePolicy !== (data?.idle_time_policy ?? null)) {
                payload.idle_time_policy = idlePolicy;
            }

            // If nothing changed
            if (Object.keys(payload).length === 0) {
                toast.info("No changes detected");
                return;
            }

            const res = await editMember({
                data: payload,
                id: data?.id,
            });

            if (res?.success) {
                toast.success(res?.message || "Member edited successfully");
            } else {
                toast.error(res?.message || "Failed to edit member", {
                    style: {
                        backgroundColor: "#ef4444",
                        color: "white",
                        border: "none",
                    },
                });
            }
        } catch (error) {
            toast.error(actionErrorMessage(error, "Something went wrong!"), {
                style: {
                    backgroundColor: "#ef4444",
                    color: "white",
                    border: "none",
                },
            });
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="space-y-6">
            <section className="overflow-hidden rounded-[12px] border border-blue-100 bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.18),_transparent_30%),linear-gradient(135deg,#f8fbff_0%,#eef5ff_42%,#e5efff_100%)] p-4 text-slate-900 shadow-[0_24px_60px_rgba(15,23,42,0.08)] dark:border-darkBorder dark:bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.12),_transparent_28%),linear-gradient(180deg,#0c1524_0%,#111b2d_100%)] dark:text-white dark:shadow-[0_30px_80px_rgba(2,6,23,0.35)] sm:p-6">
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="flex items-start gap-3">
                            <Button
                                type="button"
                                variant="outline2"
                                size="icon"
                                className="border-blue-200 bg-white/80 text-slate-700 hover:bg-white hover:text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10 dark:hover:text-white"
                                onClick={() => router.back()}
                            >
                                <ArrowLeft className="size-4" />
                            </Button>
                            <div>
                                <p className="text-sm text-slate-500 dark:text-white/65">Employees</p>
                                <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                                    Update Employee
                                </h1>
                                <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base dark:text-white/70">
                                    Update employee information, permissions, payroll context,
                                    and workspace preferences.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col gap-3 sm:flex-row">
                            <Button
                                type="button"
                                variant="outline2"
                                className="border-blue-200 bg-white/80 text-slate-700 hover:bg-white hover:text-slate-900 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10 dark:hover:text-white"
                                onClick={() => router.back()}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                form="member-details-form"
                                disabled={loading}
                                className=""
                            >
                                <Save className="size-4" />
                                {loading ? "Saving..." : "Save Changes"}
                            </Button>
                        </div>
                    </div>

                    <div className="rounded-[12px] border border-white/60 bg-white/72 p-4 backdrop-blur-md dark:border-white/10 dark:bg-white/5 sm:p-6">
                        <div className="grid gap-6 xl:grid-cols-[1.2fr_2fr] xl:items-center">
                            <div className="flex items-start gap-4 sm:gap-5">
                                <Avatar className="size-20 border border-primary/60 dark:border-primary/60 bg-white shadow-[0_0_0_8px_rgba(59,130,246,0.08)] sm:size-28 dark:bg-white/10">
                                    <AvatarImage
                                        src={data?.image}
                                        alt={data?.name}
                                        className="object-cover"
                                    />
                                    <AvatarFallback className="bg-transparent text-3xl font-semibold text-slate-900 dark:text-white">
                                        {data?.name?.charAt(0) || "U"}
                                    </AvatarFallback>
                                </Avatar>

                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-3">
                                        <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">
                                            {data?.name || "Unknown Employee"}
                                        </h2>
                                        <span className="rounded-full border border-primary bg-blue-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-blue-700 dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-primary">
                                            {data?.role || "Employee"}
                                        </span>
                                    </div>

                                    <div className="mt-3 space-y-2 text-sm text-slate-600 dark:text-white/72">
                                        <div className="flex items-center gap-2">
                                            <Mail className="size-4 text-primary" />
                                            <span className="truncate">{data?.email || "No email"}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Globe2 className="size-4 text-primary" />
                                            <span>{data?.time_zone || "UTC"}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
                                <div className="rounded-[12px] border border-white/70 bg-white/70 px-4 py-4 dark:border-white/10 dark:bg-black/10">
                                    <div className="flex items-center gap-2 text-slate-500 dark:text-white/65">
                                        <CalendarDays className="size-4 text-primary dark:text-primary" />
                                        <span className="text-xs uppercase tracking-[0.16em]">
                                            Member Since
                                        </span>
                                    </div>
                                    <p className="mt-3 text-lg font-semibold text-slate-900 dark:text-white">
                                        {formatDateLabel(data?.created_at)}
                                    </p>
                                </div>

                                <MemberWorkDialog list="projects" memberId={data?.id} memberName={memberName} count={totalProjects}>
                                    <button type="button" className={cn(workTileClass, "rounded-[12px] border border-white/70 bg-white/70 px-4 py-4 dark:border-white/10 dark:bg-black/10")}>
                                        <span className="flex items-center gap-2 text-slate-500 dark:text-white/65">
                                            <FolderKanban className="size-4 text-primary dark:text-primary" />
                                            <span className="text-xs uppercase tracking-[0.16em]">
                                                Total Projects
                                            </span>
                                        </span>
                                        <span className="mt-3 flex items-center justify-between text-lg font-semibold text-slate-900 dark:text-white">
                                            {totalProjects}
                                            <ChevronRight className={workTileArrowClass} />
                                        </span>
                                    </button>
                                </MemberWorkDialog>

                                <MemberWorkDialog list="pending-tasks" memberId={data?.id} memberName={memberName} count={pendingTasks}>
                                    <button type="button" className={cn(workTileClass, "rounded-[12px] border border-white/70 bg-white/70 px-4 py-4 dark:border-white/10 dark:bg-black/10")}>
                                        <span className="flex items-center gap-2 text-slate-500 dark:text-white/65">
                                            <Clock3 className="size-4 text-primary dark:text-primary" />
                                            <span className="text-xs uppercase tracking-[0.16em]">
                                                Pending Tasks
                                            </span>
                                        </span>
                                        <span className="mt-3 flex items-center justify-between text-lg font-semibold text-slate-900 dark:text-white">
                                            {pendingTasks}
                                            <ChevronRight className={workTileArrowClass} />
                                        </span>
                                    </button>
                                </MemberWorkDialog>

                                <div className="rounded-[12px] border border-white/70 bg-white/70 px-4 py-4 dark:border-white/10 dark:bg-black/10">
                                    <div className="flex items-center gap-2 text-slate-500 dark:text-white/65">
                                        <ShieldCheck className="size-4 text-primary dark:text-primary" />
                                        <span className="text-xs uppercase tracking-[0.16em]">
                                            Employment Status
                                        </span>
                                    </div>
                                    <p className="mt-3 text-lg font-semibold text-slate-900 dark:text-white">
                                        {data?.status === "probation"
                                            ? "Probation"
                                            : data?.status === "permanent"
                                                ? "Permanent"
                                                : "Not Set"}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="rounded-[12px] border border-borderColor bg-white/95 p-5 backdrop-blur dark:border-darkBorder dark:bg-darkSecondaryBg/95 sm:p-6">
                <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <h3 className="text-xl font-semibold text-headingTextColor dark:text-darkTextPrimary">
                            Account Controls
                        </h3>
                        <p className="mt-1 text-sm text-subTextColor dark:text-darkTextSecondary">
                            Manage workspace access and activity tracking for this employee.
                        </p>
                    </div>
                    <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-blue-700 dark:bg-blue-500/10 dark:text-primary">
                        <Sparkles className="size-3.5" />
                        HR Workspace Controls
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                    {controlItems.map((item) => {
                        const Icon = item.icon;
                        const enabled = Boolean(switches[item.key]);

                        return (
                            <div
                                key={item.key}
                                onClick={() => toggleControl(item.key)}
                                className={cn(
                                    "group relative cursor-pointer select-none overflow-hidden rounded-[12px] border p-4 transition-all duration-200 sm:p-5",
                                    enabled
                                        ? "border-primary/40 bg-blue-50/70 dark:border-primary/30 dark:bg-primary/[0.06] dark:shadow-none"
                                        : "border-borderColor bg-[#f7fafc] hover:border-primary/30 dark:border-darkBorder dark:bg-darkPrimaryBg dark:hover:border-primary/25",
                                )}
                            >
                                <span
                                    aria-hidden
                                    className={cn(
                                        "pointer-events-none absolute -right-8 -top-10 size-28 rounded-full bg-primary/20 blur-2xl transition-opacity duration-300",
                                        enabled
                                            ? "opacity-100"
                                            : "opacity-0 group-hover:opacity-60",
                                    )}
                                />

                                <div className="relative flex items-start justify-between gap-4">
                                    <div className="flex min-w-0 items-start gap-3.5">
                                        <span
                                            className={cn(
                                                "flex size-11 shrink-0 items-center justify-center rounded-2xl transition-colors",
                                                enabled
                                                    ? "bg-primary/15 text-primary"
                                                    : "bg-slate-500/10 text-subTextColor dark:bg-white/5 dark:text-darkTextSecondary",
                                            )}
                                        >
                                            <Icon className="size-5" />
                                        </span>

                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <p className="text-sm font-semibold leading-none text-headingTextColor dark:text-darkTextPrimary">
                                                    {item.label}
                                                </p>
                                                <span
                                                    className={cn(
                                                        "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]",
                                                        enabled
                                                            ? "bg-blue-500/15 text-blue-700 dark:bg-primary/15 dark:text-primary"
                                                            : "bg-slate-500/10 text-subTextColor dark:bg-white/5 dark:text-darkTextSecondary",
                                                    )}
                                                >
                                                    {enabled ? "Enabled" : "Disabled"}
                                                </span>
                                            </div>
                                            <p className="mt-2 text-xs leading-5 text-subTextColor dark:text-darkTextSecondary">
                                                {item.hint}
                                            </p>
                                        </div>
                                    </div>

                                    <span
                                        className="shrink-0 pt-0.5"
                                        onClick={(event) => event.stopPropagation()}
                                    >
                                        <Switch
                                            checked={enabled}
                                            aria-label={item.label}
                                            onCheckedChange={(val) =>
                                                setSwitches((prev) => ({ ...prev, [item.key]: val }))
                                            }
                                        />
                                    </span>
                                </div>

                                <div className="relative mt-4 flex items-center gap-2 border-t border-dashed border-borderColor pt-3 dark:border-darkBorder">
                                    <span
                                        className={cn(
                                            "size-1.5 shrink-0 rounded-full",
                                            enabled ? "bg-primary" : "bg-slate-400/70 dark:bg-white/25",
                                        )}
                                    />
                                    <p className="text-xs text-subTextColor dark:text-darkTextSecondary">
                                        {enabled ? item.enabledCaption : item.disabledCaption}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>

            <section className="rounded-[12px] border border-borderColor bg-white/95 p-5 backdrop-blur dark:border-darkBorder dark:bg-darkSecondaryBg/95 sm:p-6">
                <div className="mb-5">
                    <h3 className="text-xl font-semibold text-headingTextColor dark:text-darkTextPrimary">
                        Idle Settings
                    </h3>
                    <p className="mt-1 text-sm text-subTextColor dark:text-darkTextSecondary">
                        Give this employee their own idle settings, or keep the
                        organization&apos;s. Applied by the desktop app within about
                        10 minutes of saving.
                    </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                        <label
                            htmlFor="member-idle-minutes"
                            className="text-sm font-medium text-headingTextColor dark:text-darkTextPrimary"
                        >
                            Idle minutes limit
                        </label>
                        <div className="relative">
                            <Clock3 className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subTextColor dark:text-darkTextSecondary" />
                            <Input
                                id="member-idle-minutes"
                                // Text, not number: a number input reports "" for what it
                                // cannot parse ("1e"), which would read as "follow the
                                // organization" and clear the override unseen.
                                type="text"
                                inputMode="numeric"
                                autoComplete="off"
                                maxLength={3}
                                placeholder={`Organization default (${orgIdleMinutes})`}
                                value={idle.minutes}
                                onChange={(event) =>
                                    setIdle((prev) => ({
                                        ...prev,
                                        minutes: event.target.value,
                                    }))
                                }
                                aria-invalid={idleMinutesInvalid}
                                aria-describedby="member-idle-minutes-help"
                                className="pl-9 pr-16 dark:bg-darkPrimaryBg dark:border-darkBorder"
                            />
                            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-subTextColor dark:text-darkTextSecondary">
                                minutes
                            </span>
                        </div>
                        <p
                            id="member-idle-minutes-help"
                            className={cn(
                                "text-xs",
                                idleMinutesInvalid
                                    ? "text-red-500"
                                    : "text-subTextColor dark:text-darkTextSecondary",
                            )}
                        >
                            {idleMinutesInvalid
                                ? "Enter a whole number from 1 to 60, or leave it empty."
                                : `Leave empty to follow the organization (${orgIdleMinutes} minutes).`}
                        </p>
                    </div>

                    <div className="space-y-2">
                        <label
                            id="member-idle-policy-label"
                            className="text-sm font-medium text-headingTextColor dark:text-darkTextPrimary"
                        >
                            Keep idle time
                        </label>
                        <Select
                            value={idle.policy}
                            onValueChange={(value) =>
                                setIdle((prev) => ({
                                    ...prev,
                                    policy: value as MemberIdlePolicy,
                                }))
                            }
                        >
                            <SelectTrigger
                                aria-labelledby="member-idle-policy-label"
                                className="dark:bg-darkPrimaryBg dark:border-darkBorder"
                            >
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="dark:border-darkBorder">
                                <SelectItem value="inherit">
                                    Follow organization ({idleTimePolicyLabel(orgIdlePolicy)})
                                </SelectItem>
                                {IDLE_TIME_POLICY_OPTIONS.map((option) => (
                                    <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <p className="text-xs text-subTextColor dark:text-darkTextSecondary">
                            {idleTimePolicyDescription(effectiveIdlePolicy)}
                        </p>
                    </div>
                </div>
            </section>

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_380px]">
                <div className="space-y-6">
                    <div className="rounded-[12px] border border-borderColor bg-white p-5 dark:border-darkBorder dark:bg-darkSecondaryBg sm:p-6">
                        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h3 className="text-xl font-semibold text-headingTextColor dark:text-darkTextPrimary">
                                    Employee Information
                                </h3>
                                <p className="text-sm text-subTextColor dark:text-darkTextSecondary">
                                    Keep this profile accurate for payroll, permissions, and leave
                                    eligibility.
                                </p>
                            </div>
                            <span className="rounded-full bg-bgSecondary px-3 py-1 text-xs font-medium text-subTextColor dark:bg-darkPrimaryBg dark:text-darkTextSecondary">
                                Last updated {formatDateLabel(data?.updated_at)}
                            </span>
                        </div>

                        <Form {...form}>
                            <form
                                id="member-details-form"
                                onSubmit={form.handleSubmit(onSubmit)}
                                className="space-y-5"
                            >
                                <div className="grid gap-4 md:grid-cols-2">
                                    <FormField
                                        control={form.control}
                                        name="name"
                                        render={({ field }) => (
                                            <FormItem className="w-full min-w-0">
                                                <FormLabel required>Full Name</FormLabel>
                                                <FormControl>
                                                    <div className="relative">
                                                        <UserRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subTextColor dark:text-darkTextSecondary" />
                                                        <Input
                                                            {...field}
                                                            className="!h-[52px] min-h-[52px] pl-9 dark:border-darkBorder dark:bg-darkPrimaryBg"
                                                        />
                                                    </div>
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="email"
                                        render={({ field }) => (
                                            <FormItem className="w-full min-w-0">
                                                <FormLabel required>Email Address</FormLabel>
                                                <FormControl>
                                                    <div className="relative">
                                                        <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subTextColor dark:text-darkTextSecondary" />
                                                        <Input
                                                            {...field}
                                                            className="!h-[52px] min-h-[52px] pl-9 dark:border-darkBorder dark:bg-darkPrimaryBg"
                                                        />
                                                    </div>
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <div className="grid gap-4 md:grid-cols-2">
                                    <PhoneNumberField
                                        control={form.control}
                                        name="phone"
                                        label="Phone Number"
                                        placeholder="Phone Number"
                                        inputClassName="!h-[52px] min-h-[52px]"
                                    />

                                    <FormField
                                        control={form.control}
                                        name="birth_day"
                                        render={({ field }) => (
                                            <FormItem className="flex w-full min-w-0 flex-col">
                                                <FormLabel>Date of Birth</FormLabel>
                                                <Popover open={dobOpen} onOpenChange={setDobOpen}>
                                                    <PopoverTrigger asChild>
                                                        <FormControl>
                                                            <button
                                                                type="button"
                                                                onPointerEnter={warmCalendarForDOB}
                                                                onFocus={warmCalendarForDOB}
                                                                className={cn(
                                                                    "flex h-10 w-full items-center justify-between rounded-lg border border-input bg-transparent px-3 py-2 text-left text-sm dark:border-darkBorder dark:bg-darkPrimaryBg",
                                                                    "!h-[52px] min-h-[52px] py-0",
                                                                    !field.value &&
                                                                    "text-muted-foreground dark:text-darkTextSecondary",
                                                                )}
                                                            >
                                                                <span>{field.value || "Select date"}</span>
                                                                <CalendarDays className="size-4 text-subTextColor dark:text-darkTextSecondary" />
                                                            </button>
                                                        </FormControl>
                                                    </PopoverTrigger>
                                                    <PopoverContent className="w-auto overflow-hidden p-0" align="start">
                                                        {/* react-day-picker loads with the first open (see lazy-calendar). */}
                                                        <LazyCalendarForDOB
                                                            mode="single"
                                                            selected={dobDate}
                                                            defaultMonth={dobDate}
                                                            captionLayout="dropdown"
                                                            onSelect={(selectedDate) => {
                                                                if (!selectedDate) return;
                                                                setDobDate(selectedDate);
                                                                setDobOpen(false);
                                                                field.onChange(formatDateOnly(selectedDate));
                                                            }}
                                                        />
                                                    </PopoverContent>
                                                </Popover>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <div className="grid gap-4 md:grid-cols-2">
                                    <FormField
                                        control={form.control}
                                        name="role"
                                        render={({ field }) => (
                                            <FormItem className="w-full min-w-0">
                                                <FormLabel required>User Role</FormLabel>
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger className="!h-[52px] min-h-[52px] w-full py-0 dark:border-darkBorder dark:bg-darkPrimaryBg">
                                                            <SelectValue placeholder="Select a role" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {logInUserData?.role === "admin" ? (
                                                            <SelectItem className="min-h-[52px]" value="admin">Admin</SelectItem>
                                                        ) : null}
                                                        <SelectItem className="min-h-[52px]" value="manager">Manager</SelectItem>
                                                        <SelectItem className="min-h-[52px]" value="hr">HR</SelectItem>
                                                        <SelectItem className="min-h-[52px]" value="project_manager">
                                                            Project Manager
                                                        </SelectItem>
                                                        <SelectItem className="min-h-[52px]" value="employee">Employee</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="status"
                                        render={({ field }) => (
                                            <FormItem className="w-full min-w-0">
                                                <FormLabel>Employment Status</FormLabel>
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger className="!h-[52px] min-h-[52px] w-full py-0 dark:border-darkBorder dark:bg-darkPrimaryBg">
                                                            <SelectValue placeholder="Select employment status" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {employmentStatusOptions.map((status) => (
                                                            <SelectItem className="min-h-[52px]" key={status.value} value={status.value}>
                                                                {status.label}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <div className="grid gap-4 md:grid-cols-2">
                                    <FormField
                                        control={form.control}
                                        name="gender"
                                        render={({ field }) => (
                                            <FormItem className="w-full min-w-0">
                                                <FormLabel required>Gender</FormLabel>
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger className="!h-[52px] min-h-[52px] w-full py-0 capitalize dark:border-darkBorder dark:bg-darkPrimaryBg">
                                                            <SelectValue placeholder="Select gender" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {genderOptions.map((g) => (
                                                            <SelectItem key={g} value={g} className="min-h-[52px] capitalize">
                                                                {g}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="time_zone"
                                        render={({ field }) => (
                                            <FormItem className="flex w-full min-w-0 flex-col">
                                                <FormLabel required>Time Zone</FormLabel>
                                                <Popover>
                                                    <PopoverTrigger asChild>
                                                        <FormControl>
                                                            <Button
                                                                variant="outline2"
                                                                role="combobox"
                                                                className="!h-[52px] min-h-[52px] w-full justify-between py-0 dark:border-darkBorder dark:bg-darkPrimaryBg dark:text-darkTextPrimary hover:dark:bg-darkPrimaryBg"
                                                            >
                                                                <span className="truncate">
                                                                    {field.value
                                                                        ? popularTimeZoneList.find(
                                                                            (tz) => tz.value === field.value,
                                                                        )?.label
                                                                        : "Select time zone"}
                                                                </span>
                                                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                                            </Button>
                                                        </FormControl>
                                                    </PopoverTrigger>
                                                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0 dark:border-darkBorder dark:bg-darkSecondaryBg">
                                                        <Command className="dark:bg-darkSecondaryBg">
                                                            <CommandInput placeholder="Search time zone..." />
                                                            <CommandList className="no-scrollbar overflow-y-scroll scroll-smooth">
                                                                <CommandEmpty>No time zone found.</CommandEmpty>
                                                                <CommandGroup>
                                                                    {popularTimeZoneList.map((tz) => (
                                                                        <CommandItem
                                                                            key={tz.value}
                                                                            value={tz.label}
                                                                            onSelect={() => {
                                                                                form.setValue("time_zone", tz.value);
                                                                                document.dispatchEvent(
                                                                                    new KeyboardEvent("keydown", {
                                                                                        key: "Escape",
                                                                                    }),
                                                                                );
                                                                            }}
                                                                            className="min-h-[52px] cursor-pointer hover:dark:bg-darkPrimaryBg"
                                                                        >
                                                                            <Check
                                                                                className={cn(
                                                                                    "mr-2 h-4 w-4",
                                                                                    tz.value === field.value
                                                                                        ? "opacity-100"
                                                                                        : "opacity-0",
                                                                                )}
                                                                            />
                                                                            {tz.label}
                                                                        </CommandItem>
                                                                    ))}
                                                                </CommandGroup>
                                                            </CommandList>
                                                        </Command>
                                                    </PopoverContent>
                                                </Popover>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                </div>

                                <div className="rounded-[12px] border border-borderColor bg-bgSecondary/50 p-4 dark:border-darkBorder dark:bg-darkPrimaryBg">
                                    <div className="flex items-start gap-3">
                                        <div className="rounded-2xl bg-primary/10 p-2 text-primary">
                                            <MapPin className="size-4" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-headingTextColor dark:text-darkTextPrimary">
                                                Workspace Snapshot
                                            </p>
                                            <p className="mt-1 text-sm text-subTextColor dark:text-darkTextSecondary">
                                                {data?.time_zone || "UTC"} timezone and{" "}
                                                {switches.is_active ? "active" : "inactive"} account
                                                access.
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-3 border-t border-borderColor pt-4 dark:border-darkBorder">
                                    <Button type="submit" disabled={loading}>
                                        <Save className="size-4" />
                                        {loading ? "Saving..." : "Save Profile"}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline2"
                                        className="dark:border-darkBorder dark:bg-darkPrimaryBg dark:text-darkTextPrimary"
                                        onClick={() => router.back()}
                                    >
                                        Cancel
                                    </Button>
                                </div>
                            </form>
                        </Form>
                    </div>
                </div>

                <aside className="space-y-6">
                    <div className="rounded-[12px] border border-borderColor bg-white p-5 dark:border-darkBorder dark:bg-darkSecondaryBg">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h3 className="text-lg font-semibold text-headingTextColor dark:text-darkTextPrimary">
                                    Work Schedule
                                </h3>
                                <p className="mt-1 text-sm text-subTextColor dark:text-darkTextSecondary">
                                    Assigned shift details and attendance rules.
                                </p>
                            </div>
                            <div className="rounded-2xl bg-primary/10 p-2 text-primary">
                                <CalendarDays className="size-4" />
                            </div>
                        </div>

                        {assignedSchedule ? (
                            <div className="mt-5 space-y-4">
                                <div className="rounded-[12px] border border-borderColor bg-bgSecondary/70 p-4 dark:border-darkBorder dark:bg-darkPrimaryBg">
                                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-subTextColor dark:text-darkTextSecondary">
                                        Schedule Name
                                    </p>
                                    <p className="mt-2 text-base font-semibold text-headingTextColor dark:text-darkTextPrimary">
                                        {assignedSchedule.name}
                                    </p>
                                    <div className="mt-4 grid grid-cols-2 gap-3">
                                        <div className="rounded-[12px] bg-white px-3 py-3 dark:bg-darkSecondaryBg">
                                            <p className="text-xs text-subTextColor dark:text-darkTextSecondary">
                                                Start Time
                                            </p>
                                            <p className="mt-1 text-sm font-semibold text-headingTextColor dark:text-darkTextPrimary">
                                                {formatScheduleTime(assignedSchedule.start_time)}
                                            </p>
                                        </div>
                                        <div className="rounded-[12px] bg-white px-3 py-3 dark:bg-darkSecondaryBg">
                                            <p className="text-xs text-subTextColor dark:text-darkTextSecondary">
                                                End Time
                                            </p>
                                            <p className="mt-1 text-sm font-semibold text-headingTextColor dark:text-darkTextPrimary">
                                                {formatScheduleTime(assignedSchedule.end_time)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="mt-5 rounded-[12px] border border-dashed border-borderColor bg-bgSecondary/60 p-5 dark:border-darkBorder dark:bg-darkPrimaryBg">
                                <p className="text-sm font-medium text-headingTextColor dark:text-darkTextPrimary">
                                    No schedule assigned
                                </p>
                                <p className="mt-1 text-sm text-subTextColor dark:text-darkTextSecondary">
                                    This employee does not currently have a shift schedule linked to
                                    the profile.
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="rounded-[12px] border border-borderColor bg-white p-5 dark:border-darkBorder dark:bg-darkSecondaryBg">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-semibold text-headingTextColor dark:text-darkTextPrimary">
                                Quick Insights
                            </h3>
                        </div>

                        <div className="mt-5 space-y-3 text-sm">
                            <div className="flex items-center justify-between rounded-[12px] bg-bgSecondary px-4 py-3 dark:bg-darkPrimaryBg">
                                <span className="flex items-center gap-2 text-subTextColor dark:text-darkTextSecondary">
                                    <Clock3 className="size-4" />
                                    Last Updated
                                </span>
                                <span className="font-medium text-headingTextColor dark:text-darkTextPrimary">
                                    {formatDateLabel(data?.updated_at)}
                                </span>
                            </div>
                            <MemberWorkDialog list="projects" memberId={data?.id} memberName={memberName} count={totalProjects}>
                                <button type="button" className={cn(workTileClass, "flex items-center justify-between rounded-[12px] bg-bgSecondary px-4 py-3 dark:bg-darkPrimaryBg")}>
                                    <span className="flex items-center gap-2 text-subTextColor dark:text-darkTextSecondary">
                                        <BriefcaseBusiness className="size-4" />
                                        Total Projects
                                    </span>
                                    <span className="flex items-center gap-1.5 font-medium text-headingTextColor dark:text-darkTextPrimary">
                                        {totalProjects}
                                        <ChevronRight className={workTileArrowClass} />
                                    </span>
                                </button>
                            </MemberWorkDialog>
                            <MemberWorkDialog list="pending-tasks" memberId={data?.id} memberName={memberName} count={pendingTasks}>
                                <button type="button" className={cn(workTileClass, "flex items-center justify-between rounded-[12px] bg-bgSecondary px-4 py-3 dark:bg-darkPrimaryBg")}>
                                    <span className="flex items-center gap-2 text-subTextColor dark:text-darkTextSecondary">
                                        <Check className="size-4" />
                                        Pending Tasks
                                    </span>
                                    <span className="flex items-center gap-1.5 font-medium text-headingTextColor dark:text-darkTextPrimary">
                                        {pendingTasks}
                                        <ChevronRight className={workTileArrowClass} />
                                    </span>
                                </button>
                            </MemberWorkDialog>
                            <div className="flex items-center justify-between rounded-[12px] bg-bgSecondary px-4 py-3 dark:bg-darkPrimaryBg">
                                <span className="flex items-center gap-2 text-subTextColor dark:text-darkTextSecondary">
                                    <Shield className="size-4" />
                                    User Role
                                </span>
                                <span className="font-medium capitalize text-headingTextColor dark:text-darkTextPrimary">
                                    {String(data?.role || "employee").replaceAll("_", " ")}
                                </span>
                            </div>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
};

export default SingleMemberPage;
