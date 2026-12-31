/* eslint-disable @typescript-eslint/no-explicit-any */
import type { IdleTimePolicy } from "@/lib/idleTimePolicy";
import type { SignupSource } from "@/lib/signupSources";

export interface IMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface IResponse<T> {
  statusCode: number;
  data: T;
  message: string;
  success: boolean;
  meta?: IMeta | null;
  errorMessages?: { path: string; message: string }[];
}

type TRole = "project_manager" | "admin" | "hr" | "manager" | "employee";
export type EmploymentStatus = "probation" | "permanent";

export const LeaveTypeApplicableFor = {
  all: "all",
  probation: "probation",
  permanent: "permanent",
} as const;

export interface ISigninResponse {
  id: number;
  company_id: number;
  name: string;
  email: string;
  phone: string | null;
  image: string | null;
  role: TRole;
  is_active: boolean;
  last_deactivate: string | null; // ISO datetime
  is_deleted: boolean;
  is_tracking: boolean;
  url_tracking: boolean;
  time_zone: string;
  multi_factor_auth: boolean;
  updated_at: string; // ISO datetime
  created_at: string; // ISO datetime
  userOtpId: number | null;
  accessToken: string;
  refreshToken: string;
}

export interface IUser {
  id: number;
  company_id: number;
  name: string;
  email: string;
  phone: string;
  image: string;
  role: string;
  is_active: boolean;
  is_deleted: boolean;
  is_tracking: boolean;
  url_tracking: boolean;
  time_zone: string;
  multi_factor_auth: boolean;
  updated_at: string;
  created_at: string;
}

export interface IMember extends IUser {
  project: number;
}

export type SearchParams = { [key: string]: string | string[] | undefined };

export interface IMutation<T> {
  data: T;
  id: number | undefined;
}

export interface ProjectAssign {
  user: User;
  assignedBy: {
    id: number;
    name: string;
  };
  assigned_at: string;
}

export interface ProjectManagerAssign {
  user: User;
}
// project types
export type ProjectStatus = "pending" | "active" | "completed" | "archived";

export interface User {
  id: number;
  name: string;
  email: string;
  image: string | null;
  time_zone?: string;
}

export interface ProjectSummary {
  spend: string;
  is_over_budget: boolean;
  duration: string;
}

export interface IProject {
  id: number;
  company_id: number;
  name: string;
  client_id: number | null;
  status: string;
  description: string | null;
  start_date: string;
  deadline: string | null;
  is_idle_time: boolean;
  budget: number | null;
  client: Client | null;
  projectAssigns: ProjectAssign[];
  projectManagerAssigns: ProjectManagerAssign[];
  summary: ProjectSummary;
}

export interface ICreateProjectPayload {
  name: string;
  client_id: number | string;
  manager_ids: number[] | string[];
  user_ids: number[];
  status?: string;
  description: string;
  start_date: string;
  deadline: string;
  budget: number | string;
}

export interface ITask {
  id: number;
  company_id: number;
  project_id: number;
  user_id: number;
  name: string;
  description: string | null;
  deadline: string | null;
  priority: string | null;
  assigned_by: number;
  status: "pending" | "processing" | "complete" | "cancelled";
  updated_at: string;
  created_at: string;
  duration: string;
  project: {
    id: number;
    name: string;
  };
  assignedBy: IUser;
  user: IUser;
}

export interface ISingleTask {
  id: number;
  name: string;
  deadline: string | null;
  description: string | null;
  status: string;
  project_id: number;
  project_name: string;
  user_id: number;
  user_name: string;
  assigned_user_id: number;
  assigned_user_name: string;
  email: string;
  image: string | null;
  duration: string;
}

export type ISearchParams = Promise<{
  [key: string]: string | string[] | number | undefined;
}>;

export interface ISearchParamsProps {
  searchParams: ISearchParams;
}

export interface ITimeSheetEntry {
  id: number;
  company_id: number;
  user_id: number;
  project_id: number;
  task_id: number | null;
  time_entries_id: number;
  notes?: string;
  start_time: string;
  end_time: string;
  duration: number;
  system_update: string;
  status: "pending" | "processing" | "complete" | "cancelled";
  updated_at: string;
  created_at: string;
  project: {
    id: number;
    name: string;
  };
  task: any | null;
  timeEntry: {
    id: number;
    is_manual_entry: boolean;
  };

  format_start_time: string; // e.g. "02:35 PM"
  format_end_time: string; // e.g. "07:16 PM"
  format_duration: string; // e.g. "04:41:40"

  start: number; // decimal hour (14.58)
  end: number; // decimal hour (19.26)
}

export interface Company {
  id: number;
  name: string;
  phone: string;
  address: string;
  email: string;
}

export interface ILeaveRequest {
  id: number;
  company_id: number;
  user_id: number;
  leave_type_id: number;
  start_date: string;
  end_date: string;
  leave_count: number;
  approved_hours: number;
  approved_hours_formatted: string;
  reason: string;
  hr_approved: boolean;
  admin_approved: boolean;
  is_rejected: boolean;
  rejected_by: number | null;
  reject_reason: string | null;
  created_at: string;
  updated_at: string;
  status: LeaveStatus;
  leaveType: LeaveType;
  user?: LeaveUser;
  company?: Company;
}

export interface Project {
  id: number;
  name: string;
  description?: string;
}

export interface IManualTimeEntry {
  id: number;
  start_time: string;
  end_time: string;
  duration: number;
  status: "pending" | "processing" | "complete" | "cancelled";
  user_id: number;
  project_id: number;
  task?: { id: number; name: string };
  system_update: string;
  notes: string | null;
  created_at: string;
  user: User;
  project: Project;
  date: string;
  format_start_time: string;
  format_end_time: string;
}

export interface IUrl {
  url: string;
  duration: string;
  session: number;
}

export interface IStatItem {
  label: string;
  value: string;
  change: string;
  is_improved: boolean;
}

export interface IWorkStat extends IStatItem {
  raw_hours: number;
}

export interface IDashboardStats {
  activity: IStatItem;
  work: IWorkStat;
  projects: IStatItem;
  members: IStatItem;
}

export interface IDuration {
  hours: number;
  formatted: string;
}

/**
 * One row of GET /admin/core-member, exactly as the API answers it for every
 * role (backend Admin/admin.query.ts, `shapeCoreMemberRanking`). It no longer
 * sends the member's e-mail, idle / active hours or project / task counts.
 */
export interface ICoreMember {
  user_id: number;
  name: string;
  image: string;
  work_duration: IDuration;
  activity: number;
  rank: number;
}

export interface ILeaveStats {
  allowed: number;
  taken: number;
  remaining: number;
}

export interface ILeaveDetails {
  paid_leave: number;
  casual_leave: number;
  sick_leave: number;
  maternity_leave: number;
}

export interface IUserLeaveData {
  user: LeaveUser;
  year: number;
  total_allowed: number;
  total_taken: number;
  total_remaining: number;
  available: number;
  approved_leave_hours: number;
  approved_leave_hours_formatted: string;
  leave_types: LeaveTypeSummary[];
}

export interface ILeaveDetailsResponse {
  data: IUserLeaveData[];
  details: {
    year: number;
    leave_types: LeaveType[];
  };
}

export type ICompany = {
  id: number;
  name: string;
  email: string;
  phone: string;
  is_active: boolean;
  has_trialed_once: boolean;
  address: string;
  time_zone: string;
  idle_minutes_limit: number;
  idle_time_policy: IdleTimePolicy;
  url_tracking_enabled: boolean;
  screenshot_delete_enabled: boolean;
  week_start: string;
  weekly_leave_count: number;
  paid_leave: number;
  casual_leave: number;
  sick_leave: number;
  maternity_leave: number;
  app_notify: boolean;
  email_notify: boolean;
  currency: string;
  updated_at: string;
  created_at: string;
};

/* ---------------- Organization onboarding ---------------- */

/**
 * `POST /auth/signin` answers 200 with this shape — not a token pair — when
 * the account was verified on the marketing site but never finished creating
 * its organization. `accessToken`/`refreshToken` are explicitly null, so
 * nothing may be written to the session cookies for it.
 */
export interface IOrganizationOnboardingSession {
  redirect: string;
  email: string;
  /**
   * The pending user's name, when the API build in front of us sends one.
   * Optional on purpose: it is only a seed for the organization-name
   * suggestions, and nothing in the onboarding flow may depend on it.
   */
  name?: string | null;
  accessToken: null;
  refreshToken: null;
}

/** Mirrors the API's `WeekDay` enum. */
export type WeekStartDay =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday"
  | "Sunday";

/** Everything `POST /company` ignores and `PATCH /company/:id` owns. */
export interface IWorkspacePreferences {
  week_start: WeekStartDay;
  weekly_leave_count: number;
  idle_minutes_limit: number;
  currency: string;
}

export interface ICreateOrganizationPayload extends IWorkspacePreferences {
  name: string;
  phone: string;
  address: string;
  time_zone: string;
  /** Carried over from the sign-in response; never collected from the form. */
  email: string;
  /** "How did you hear about us?" — write-once, sent with `POST /company`. */
  signup_source: SignupSource;
  /** Free text that only accompanies `signup_source: "other"`. */
  signup_source_detail?: string;
}

export interface IOrganizationSubscription {
  id: number;
  company_id: number;
  plan_id: number;
  seat_limit: number;
  status: string;
  billing_cycle: string;
  trial_ends_at: string | null;
  current_period_start: string;
  current_period_end: string;
}

/**
 * `POST /company` answers with the freshly created admin user flattened at the
 * root, plus the company, its reverse-trial subscription and a usable token
 * pair — the same session material a normal sign-in returns.
 */
export interface ICreateOrganizationResponse {
  id: number;
  name: string;
  email: string;
  role: string;
  phone: string | null;
  image: string | null;
  time_zone: string;
  company_id: number;
  company: ICompany;
  subscription: IOrganizationSubscription | null;
  accessToken: string;
  refreshToken: string;
}

export interface ICreateOrganizationResult {
  success: boolean;
  message: string;
  data?: ICreateOrganizationResponse;
  /**
   * Preference writes that failed *after* the company already existed. The
   * account is usable either way, so these are surfaced as advisories rather
   * than turning the whole step into a failure.
   */
  warnings?: string[];
}

// Members Stats in Dashboard
export interface IDuration {
  hours: number;
  formatted: string;
}

export interface IActivityStats {
  work_duration: IDuration;
  idle_duration: IDuration;
  active_duration: IDuration;
  activity_percentage: number;
}

export interface ICurrentTask {
  task_name: string;
  project_name: string;
}

export type WeeklyChartData = Record<
  "0" | "1" | "2" | "3" | "4" | "5" | "6",
  number
>;

export interface IMembersStatsDashboard {
  user_id: number;
  name: string;
  email: string;
  image: string | null;
  today: IActivityStats;
  this_week: IActivityStats;
  projects_assigned: number;
  current_task: ICurrentTask | null;
  last_active: string;
  weekly_chart: WeeklyChartData;
}

export interface Task {
  id: number | null;
  name: string | null;
  description?: string | null;
  duration?: string;
  user: User;
  status?: string;
}

export interface TimeSpan {
  start: string;
  end: string;
  start_local: string;
  end_local: string;
}

export interface IDailyTimeEntryItem {
  project: Project;
  task: Task;
  is_manual: boolean;
  total_duration_hours: number;
  total_duration_formatted: string;
  activity_score_avg: number | null;
  span: TimeSpan;
}

export interface IDailyTimeTrackerData {
  user_id: number;
  time_zone: string;
  date: string;
  totals: {
    duration_hours: number;
    duration_formatted: string;
  };
  items: IDailyTimeEntryItem[];
}

// ===========================
export interface Client {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  company_id: number;
  is_active: boolean;
  updated_at: string;
  created_at: string;
}

export interface ProjectAssign {
  id: number;
  name: string;
  email: string;
  image: string | null;
  duration: string;
  assignedBy: {
    id: number;
    name: string;
  };
  assigned_at: string;
}

export interface ProjectSummary {
  spend: string;
  is_over_budget: boolean;
  duration: string;
}

export interface ISingleProjectData {
  id: number;
  company_id: number;
  name: string;
  client_id: number;
  status: string;
  description: string;
  start_date: string;
  deadline: string;
  is_idle_time: boolean;
  budget: number;
  client: Client;
  projectManagerAssigns: { user: User }[];
  tasks: Task[];
  projectAssigns: ProjectAssign[];
  summary: ProjectSummary;
}

export interface AnomalyDetails {
  type?: string;
  reason?: string;
  detected?: boolean;
  severity?: "low" | "medium" | "high";
}
export interface IAllScreenshot {
  id: number;
  image: string;
  corrupted: string;
  time: string;
  format_time: string;
  display_name: string;
  score: number;
  mouse_activity: number;
  keyboard_activity: number;
  duration: number;
  anomaly: AnomalyDetails;
  project_name: string;
  /** Null for a capture with no task. */
  task_name: string | null;
  /** Set on a live screenshot (see TTimelineDetail). */
  live?: LiveScreenshotMark;
}

export interface INotificationItem {
  id: number;
  company_id: number;
  user_id: number;
  message: string;
  is_read: boolean;
  reason: string;
  data: {
    id: number;
    date: string;
    name: string;
    deadline?: string;
    note: string;
  };
  created_at: string;
  updated_at: string;
}

export interface IRowAppsUrls {
  app_name: string;
  today_duration: string;
  total_duration: string;
}

export interface IDashboardAppsAndUrls {
  title: string;
  from: string;
  to: string;
  row: IRowAppsUrls[];
}

export interface INotes {
  notes: string;
  start_time: string;
  end_time: string;
  project: Project;
  task: Task;
  user: User;
}

/* =========================
 * Timeline Detail (Screenshot / Activity)
 * ========================= */
/**
 * What marks a screenshot of the day as a live one: taken because somebody
 * asked for it, not by the tracker's schedule. `id` is the live screenshot's
 * own (the screenshot's `id` is that one negated, so it never meets a
 * capture's); its activity is a reading of that moment and `duration` is 0,
 * so it adds no time and enters no average.
 */
export interface LiveScreenshotMark {
  id: number;
  /** Who asked, when they are still a member. */
  requested_by: string | null;
}

export type TTimelineDetail = {
  id: number;
  project_name: string;
  task_name: string | null;
  user_id: number;
  company_id: number;

  score: number;
  mouse_activity: number;
  keyboard_activity: number;
  duration: number; // seconds

  corrupted: "NONE" | "PARTIAL" | "FULL";
  anomaly: Record<string, any>;

  image: string;
  display_name: string;

  time: string; // ISO UTC string
  format_time: string; // e.g. "05:17 PM"

  live?: LiveScreenshotMark;
};

/* =========================
 * Timeline Slots
 * ========================= */

// Empty 10-minute slot
export type TTimelineEmptySlot = {
  type: "empty";
  from_time: string; // UTC ISO
  to_time: string; // UTC ISO
};

/**
 * An empty slot (no screenshot) that holds worked time: a manual entry, or
 * tracked time whose screenshot never arrived. Drawn as a time card.
 */
export type TTimelineTimeSlot = TTimelineEmptySlot & {
  format_from_time: string; // "04:00 PM"
  format_to_time: string;
  total_duration: number; // minutes (1–10)
  time_entry: {
    manual: boolean;
    project_name: string;
    task_name: string | null;
  };
};

// Slot with data
export type TTimelineDataSlot = {
  type: "data";

  from_time: string; // UTC ISO
  to_time: string; // UTC ISO

  date: string; // start of day UTC

  avg_score: number;
  avg_mouse_activity: number;
  avg_keyboard_activity: number;

  total_duration: number; // minutes (0–10)

  details: TTimelineDetail[];

  // internal/computed (can be omitted on frontend if desired)
  fromTs: number;
  hourKeyUTC: string;

  // formatted for UI (user timezone)
  format_from_time: string; // "05:10 PM"
  format_to_time: string; // "05:20 PM"
};

// Slot union
export type TTimelineSlot = TTimelineDataSlot | TTimelineEmptySlot | TTimelineTimeSlot;

/* =========================
 * Hour Block
 * ========================= */
export type TTimelineHourBlock = {
  hourLabel: string; // "05:00 PM - 06:00 PM"
  totalWorked: string; // HH:mm:ss
  slots: TTimelineSlot[];
};

export type TimeSheetDailyItem = {
  date: string; // YYYY-MM-DD
  duration: string; // HH:MM:SS
};

export type TimeSheetRange = {
  from_date: string; // YYYY-MM-DD
  to_date: string; // YYYY-MM-DD
  type: "single_day" | "range";
};

export type TimeSheetTotals = {
  duration_hours: string; // decimal hours as string, e.g. "20.975"
  duration_formatted: string; // HH:MM:SS
};

export type TimeSheetData = {
  user_id: number;
  time_zone: string; // e.g. "UTC"
  range: TimeSheetRange;
  daily_data: TimeSheetDailyItem[];
  totals: TimeSheetTotals;
};

export interface ISchedules {
  id?: number;
  name: string;
  start_time: string;
  end_time: string;
  grace_in_min: number;
  grace_out_min: number;
  break_in_min: number;
  allow_overtime?: boolean;
  _count?: { scheduleAssigns: number };
  scheduleAssigns?: [{ user: User }];
  start_time_local?: string;
  end_time_local?: string;
}

export type TLeaveType = "sick" | "casual" | "paid" | "maternity" | null;

export interface IDailyDataItem {
  date: string; // ISO date string (e.g. "2026-02-01")
  duration: string; // HH:mm:ss
  activity: number; // percentage (0–100)
  active_time: string; // HH:mm:ss
  idle_time: string; // HH:mm:ss
  leave_type: TLeaveType;
  is_manual_entry: boolean;
  is_manual_entry_approved: boolean;
}

export interface IDailyReportResponse {
  daily_data: IDailyDataItem[];
  total_time: string; // HH:mm:ss
  total_idle_time: string; // HH:mm:ss
  total_active_time: string; // HH:mm:ss
  activity: number; // overall activity %
}

export interface IUserWorkReport {
  user: User;
  schedule: {
    id: number;
    name: string;
    start_time: string;
    end_time: string;
    grace_in_min: number;
    grace_out_min: number;
    allow_overtime: boolean;
  };
  time_zone: string;
  from_date: string;
  to_date: string;
  summary: {
    late_days: number;
    early_days: number;
    total_late_minutes: number;
    total_early_minutes: number;
    total_late_hm: string;
    total_early_hm: string;
    total_worked_duration: string;
    earnings: null | number;
    /** Currency of `earnings`, from the payroll profile; null when no rate. */
    currency: string | null;
  };
  days: {
    date: string;
    check_in: string;
    check_out: string;
    check_in_local: string;
    check_out_local: string;
    late_minutes: number;
    early_minutes: number;
    late_hm: string;
    early_hm: string;
    worked_duration: string;
  }[];
}

export interface IApp {
  app_name: string;
  duration: string;
  session: number;
}

// insight
export interface IMonthlyWorkReportSummary {
  total_worked_duration: string;
  total_active_time: string;
  total_idle_time: string;
  total_deleted_time: string;
  avg_activity: number;
  avg_mouse_activity: number;
  avg_keyboard_activity: number;
  total_screenshots: number;
  total_anomalies: number;
  total_projects: number;
  total_tasks: number;
  total_notes: number;
  total_suspensions: number;
  total_suspension_duration: string;
  attended_days: number;
  late_days: number;
  early_days: number;
  total_late_minutes?: number;
  total_early_minutes?: number;
  total_late_hm: string;
  total_early_hm: string;
  total_leave_days: number;
  total_holidays: number;
}

export interface IMonthlyWorkReportUser {
  id: number;
  name: string;
  image: string | null;
  time_zone: string;
}

export interface IMonthlyWorkReportProjectTask {
  task_id: number | null;
  name: string;
  duration: string;
  activity: number;
  screenshot_count: number;
  anomaly_count: number;
}

export interface IMonthlyWorkReportProject {
  project_id: number;
  name: string;
  status: string;
  duration: string;
  active_time: string;
  idle_time: string;
  deleted_time: string;
  activity: number;
  screenshot_count: number;
  anomaly_count: number;
  tasks: IMonthlyWorkReportProjectTask[];
}

export interface IMonthlyWorkReportDay {
  date: string;
  weekday: string;
  worked_duration: string;
  active_time: string;
  idle_time: string;
  deleted_time: string;
  activity: number;
  screenshot_count: number;
  anomaly_count: number;
  leave_type: string | null;
  holiday: string | null;
  check_in: string | null;
  check_out: string | null;
  late_minutes: number;
  early_minutes: number;
}

export interface IMonthlyWorkReportAttendanceDay {
  date: string;
  check_in: string;
  check_out: string;
  late_minutes: number;
  early_minutes: number;
}

export interface IMonthlyWorkReportLeave {
  id: number;
  start_date: string;
  end_date: string;
  leave_count: number;
  approved_hours: number;
  reason: string | null;
  leave_type: {
    id: number;
    title: string;
    color_code: string;
  };
}

export interface IMonthlyWorkReportHoliday {
  id: number;
  name: string;
  date: string;
  description: string | null;
}

export interface IMonthlyWorkReportAnomaly {
  id: number;
  time: string;
  image: string;
  display_name: string | null;
  score: number;
  project: {
    id: number;
    name: string;
  } | null;
  task: {
    id: number;
    name: string;
  } | null;
  anomaly: {
    type: string;
    reason: string;
    detected: boolean;
    severity: string;
  };
}

export interface IMonthlyWorkReport {
  user: IMonthlyWorkReportUser;
  period: {
    year: number;
    month: number;
    from_date: string;
    to_date: string;
  };
  schedule?: {
    id: number;
    name: string;
    start_time: string;
    end_time: string;
    grace_in_min: number;
    grace_out_min: number;
    allow_overtime: boolean;
    break_in_min: number;
  };
  summary: IMonthlyWorkReportSummary;
  projects: IMonthlyWorkReportProject[];
  daily_breakdown: IMonthlyWorkReportDay[];
  attendance: IMonthlyWorkReportAttendanceDay[];
  leaves?: IMonthlyWorkReportLeave[];
  holidays?: IMonthlyWorkReportHoliday[];
  notes?: unknown[];
  anomalies: IMonthlyWorkReportAnomaly[];
  tracking_suspensions?: unknown[];
}

export interface LeaveType {
  id: number;
  title: string;
  color_code: string;
  is_active: boolean;
  days_allowed: number;
  requires_document: boolean;
  applicable_gender: LeaveApplicableGender;
  applicable_for: LeaveTypeApplicableFor;
  min_notice_days: number | null;
  allow_past_dates: boolean;
  company_id: number;
  created_at: string;
  updated_at: string;
}

export type LeaveApplicableGender = "male" | "female" | "other" | "all";
export type ApplicableGender = LeaveApplicableGender;
export type LeaveTypeApplicableFor =
  (typeof LeaveTypeApplicableFor)[keyof typeof LeaveTypeApplicableFor];
export type ApplicableFor = LeaveTypeApplicableFor;

export type LeaveStatus = "pending" | "approved" | "rejected";

export interface LeaveTypeRecord extends LeaveType {
  leave_requests_count: number;
  can_delete: boolean;
}

export interface LeaveTypeSummary {
  id: number;
  title: string;
  color_code: string;
  is_active: boolean;
  requires_document: boolean;
  applicable_gender: LeaveApplicableGender;
  applicable_for: LeaveTypeApplicableFor;
  min_notice_days: number | null;
  allow_past_dates: boolean;
  allowed: number;
  taken: number;
  remaining: number;
  approved_hours: number;
  approved_hours_formatted: string;
}

export interface UserScopedLeaveTypeRecord extends LeaveTypeRecord {
  allowed: number;
  taken: number;
  remaining: number;
  approved_hours: number;
  approved_hours_formatted: string;
}

export interface LeaveCalendarLeaveItem {
  type: "leave";
  title: string;
  id: number;
  status: LeaveStatus;
  color?: string | null;
  reason?: string | null;
  username?: string | null;
}

export interface LeaveCalendarHolidayItem {
  type: "holiday";
  title: string;
  description?: string | null;
  source?: string | null;
}

export type LeaveCalendarDayItem =
  | LeaveCalendarLeaveItem
  | LeaveCalendarHolidayItem;

export interface LeaveCalendarFilters {
  [key: string]: string | number | boolean | undefined;
  year?: string | number;
  month?: string | number;
  user_id?: string | number;
}

/**
 * Plan-retention metadata attached by the backend to leave read endpoints.
 * `history_floor`/`history_days` come from the plan's
 * attendance_leaves_retention_days limit — never recompute client-side.
 */
export interface LeaveRetentionMeta {
  history_limited: boolean;
  history_floor: string | null;
  history_days: number | null;
}

export interface LeaveCalendarData {
  days: Record<string, LeaveCalendarDayItem[]>;
  truncated?: boolean;
  retention?: LeaveRetentionMeta;
}

//  leave history
export interface LeaveUser {
  id: number;
  name: string;
  image: string | null;
  email: string;
  gender: "male" | "female" | "other";
}

export interface LeaveRecord {
  id: number;
  company_id: number;
  user_id: number;
  leave_type_id: number;
  start_date: string;
  end_date: string;
  leave_count: number;
  approved_hours: number;
  approved_hours_formatted: string;
  reason: string;
  document?: string | null;
  /**
   * Present on GET /leaves/details/user rows, whose dates/counts/hours are
   * clipped to the selected year; holds the stored values.
   */
  unscoped?: {
    start_date: string;
    end_date: string;
    leave_count: number;
    approved_hours: number;
    approved_hours_formatted: string;
  };
  hr_approved: boolean;
  admin_approved: boolean;
  is_rejected: boolean;
  rejected_by: number | null;
  reject_reason: string | null;
  created_at: string;
  updated_at: string;
  status: LeaveStatus;
  leaveType: LeaveType;
  user?: LeaveUser;
  company?: Company;
}

export interface UpdateLeaveRequestPayload {
  leave_type_id?: number;
  start_date?: string;
  end_date?: string;
  reason?: string;
}

export interface AdminLeaveHistoryFilters {
  [key: string]: string | number | boolean | undefined;
  user_id?: number;
  start_date?: string;
  end_date?: string;
  status?: LeaveStatus;
}

export interface LeaveHoliday {
  id?: number;
  name: string;
  date: string;
  duration?: number | null;
  description?: string | null;
  source?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface MandatoryLeaveImportPayload {
  holidays: Array<
    Pick<LeaveHoliday, "name" | "date" | "description" | "source">
  >;
}

export interface MandatoryLeaveParsePayload {
  file_name: string;
  file_content: string;
  file_encoding: "text" | "base64";
}

export interface MandatoryLeaveParsedHoliday extends LeaveHoliday {
  row: number;
  already_exists: boolean;
}

export interface MandatoryLeaveRejectedRow {
  row: number;
  reason: string;
  raw: unknown;
}

export interface MandatoryLeaveParseSummary {
  total_rows: number;
  parsed_count: number;
  rejected_count: number;
  existing_count: number;
}

export interface MandatoryLeaveParseResult {
  parsed: MandatoryLeaveParsedHoliday[];
  rejected: MandatoryLeaveRejectedRow[];
  summary: MandatoryLeaveParseSummary;
}

export interface LeaveTypeListFilters {
  [key: string]: string | number | boolean | undefined;
  search?: string;
  is_active?: boolean;
}

export interface LeaveTypeRecord extends LeaveType {
  leave_requests_count: number;
  can_delete: boolean;
}

export interface CreateLeaveTypePayload {
  title: string;
  color_code: string;
  days_allowed: number;
  requires_document?: boolean;
  is_active?: boolean;
  applicable_gender?: ApplicableGender;
  applicable_for?: ApplicableFor;
  min_notice_days?: number | null;
  allow_past_dates?: boolean;
}

export interface UpdateLeaveTypePayload {
  title?: string;
  color_code?: string;
  days_allowed?: number;
  requires_document?: boolean;
  is_active?: boolean;
  applicable_gender?: ApplicableGender;
  applicable_for?: ApplicableFor;
  min_notice_days?: number | null;
  allow_past_dates?: boolean;
}

export interface CreateLeaveHolidayPayload {
  name: string;
  date: string;
  duration: number;
  description?: string;
  source: string;
}
export interface UpdateLeaveHolidayPayload {
  name?: string;
  date?: string;
  duration?: number;
  description?: string;
  source?: string;
}
export interface LeaveHoliday {
  id?: number;
  name: string;
  date: string;
  duration?: number | null;
  description?: string | null;
  source?: string | null;
  created_at?: string;
  updated_at?: string;
}

export type LeaveHolidayListData =
  | LeaveHoliday[]
  | {
      holidays?: LeaveHoliday[];
      data?: LeaveHoliday[];
    };

export interface LeaveRequestTypeDropdownRecord {
  id: number;
  title: string;
  color_code: string;
  requires_document: boolean;
  applicable_gender: LeaveApplicableGender;
  applicable_for: LeaveTypeApplicableFor;
  min_notice_days: number | null;
  allow_past_dates: boolean;
  days_allowed: number;
  taken: number;
  left: number;
}

export interface UserLeaveSummary {
  user: LeaveUser;
  year: number;
  summary: {
    total_allowed: number;
    total_taken: number;
    total_remaining: number;
    available_percentage: number;
    available_leaves: number;
    approved_leave_hours: number;
    approved_leave_hours_formatted: string;
    leave_types: LeaveTypeSummary[];
  };
  requests: {
    pending: LeaveRecord[];
    approved: LeaveRecord[];
    rejected: LeaveRecord[];
  };
  next_holidays: LeaveHoliday[];
}

export interface LeaveRequestTypeDropdownRecord {
  id: number;
  title: string;
  color_code: string;
  requires_document: boolean;
  applicable_gender: LeaveApplicableGender;
  applicable_for: LeaveTypeApplicableFor;
  min_notice_days: number | null;
  allow_past_dates: boolean;
  days_allowed: number;
  taken: number;
  left: number;
}

export interface UserLeaveSummary {
  user: LeaveUser;
  year: number;
  summary: {
    total_allowed: number;
    total_taken: number;
    total_remaining: number;
    available_percentage: number;
    available_leaves: number;
    approved_leave_hours: number;
    approved_leave_hours_formatted: string;
    leave_types: LeaveTypeSummary[];
  };
  requests: {
    pending: LeaveRecord[];
    approved: LeaveRecord[];
    rejected: LeaveRecord[];
  };
  next_holidays: LeaveHoliday[];
}

export interface MandatoryLeaveImportPayload {
  holidays: Array<
    Pick<LeaveHoliday, "name" | "date" | "description" | "source">
  >;
}

export interface MandatoryLeaveParsePayload {
  file_name: string;
  file_content: string;
  file_encoding: "text" | "base64";
}

export interface MandatoryLeaveParseResult {
  parsed: MandatoryLeaveParsedHoliday[];
  rejected: MandatoryLeaveRejectedRow[];
  summary: MandatoryLeaveParseSummary;
}

/* =========================
 * Google Integration
 * ========================= */
export type GoogleConnectionStatus =
  | "connected"
  | "disconnected"
  | "expired"
  | "revoked";

export interface GoogleConnectedResponse {
  connected: boolean;
  provider: "google";
  status: GoogleConnectionStatus;
  provider_email: string | null;
  token_expiry: string | null;
  last_synced_at: string | null;
}

export interface GoogleStatusFullResponse {
  id?: number;
  provider: "google";
  type: "calendar";
  status: GoogleConnectionStatus;
  connected: boolean;
  provider_email?: string | null;
  user?: { id: number; name: string; email: string; company_id: number };
  token_expiry?: string | null;
  scope?: string[];
  metadata?: { profile_picture: string | null; calendar_id: string };
  last_synced_at?: string | null;
  disconnected_at?: string | null;
}

export interface GoogleCalendarMetadata {
  id: string;
  summary: string;
  description: string | null;
  primary: boolean;
  backgroundColor: string | null;
  foregroundColor: string | null;
  accessRole: string | null;
}

export interface GoogleEventsListItem {
  id: string;
  summary?: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  hangoutLink?: string;
  start: { dateTime?: string; date?: string; timeZone?: string };
  end: { dateTime?: string; date?: string; timeZone?: string };
  attendees?: {
    email: string;
    displayName?: string;
    responseStatus?: string;
  }[];
  organizer?: { email?: string; displayName?: string };
  status?: string;
  provider: "google";
  calendar: GoogleCalendarMetadata;
}

/* =========================
 * Microsoft Integration
 * ========================= */
export type MicrosoftConnectionStatus =
  | "connected"
  | "disconnected"
  | "expired"
  | "revoked";

export interface MicrosoftConnectedResponse {
  connected: boolean;
  provider: "microsoft";
  status: MicrosoftConnectionStatus;
  provider_email: string | null;
  token_expiry: string | null;
  last_synced_at: string | null;
}
export interface MicrosoftStatusFullResponse {
  id?: number;
  provider: "microsoft";
  type: "calendar";
  status: MicrosoftConnectionStatus;
  connected: boolean;
  provider_email?: string | null;
  user?: { id: number; name: string; email: string };
  token_expiry?: string | null;
  scope?: string[];
  metadata?: {
    display_name?: string;
    user_principal_name?: string;
    tenant_id?: string;
  };
  last_synced_at?: string | null;
  disconnected_at?: string | null;
}

export interface MicrosoftEventsListItem {
  id?: string;
  subject?: string;
  bodyPreview?: string;
  webLink?: string;
  onlineMeetingUrl?: string;
  start?: { dateTime?: string; timeZone?: string };
  end?: { dateTime?: string; timeZone?: string };
  attendees?: Array<{
    emailAddress?: { address?: string; name?: string };
    status?: { response?: string };
  }>;
  organizer?: { emailAddress?: { address?: string; name?: string } };
  isOnlineMeeting?: boolean;
  provider?: "microsoft";
}

/* =========================
 * App Integrations (monday.com + ClickUp + Asana + Jira + Trello + Slack)
 *
 * The UI only ever sees the provider-neutral `Integration` shapes below;
 * each provider's wire format (Monday / ClickUp / Asana / Jira / Trello) is
 * normalized to them in the server actions (appIntegrationAction.ts).
 * Slack is a messaging surface with its own two-section status shape (the
 * `Slack*` types further down) — it never uses the item/import shapes.
 * ========================= */
export type IntegrationConnectionStatus =
  | "connected"
  | "disconnected"
  | "expired"
  | "revoked";

export interface IntegrationStatusResponse {
  id?: number;
  provider: string;
  type: string;
  status: IntegrationConnectionStatus;
  connected: boolean;
  provider_email?: string | null;
  external_account_id?: string | null;
  metadata?: {
    account_user_id?: string | null;
    account_user_name?: string | null;
    /** Jira only (§13.1) — the Atlassian sites the connection can reach */
    sites?: { id: string; name: string; url: string }[] | null;
  } | null;
  scope?: string[];
  last_synced_at?: string | null;
  disconnected_at?: string | null;
}

/**
 * One importable container (monday board / ClickUp list / Asana project /
 * Jira project) — normalized.
 */
export interface IntegrationItem {
  /**
   * Opaque provider id — kept as a string end-to-end and never parsed by the
   * UI (Jira's is the composite `"<cloudId>:<projectId>"`, §13.1).
   */
  id: string;
  name: string;
  description?: string | null;
  /** monday `items_count` / ClickUp `task_count`; Asana + Jira expose no cheap count */
  items_count?: number | null;
  /**
   * top-level container used for group headers: Workspace, or Jira's Site.
   * Always named — providers whose workspaces can be unnamed (Trello)
   * normalize those to null in their adapter so they group as "Other".
   */
  workspace: { id: string; name: string } | null;
  /** ClickUp only — the picker groups by workspace+space (registry `groupBy: "space"`) */
  space?: { id: string; name: string } | null;
  /** row badge next to the name: ClickUp Folder / Asana Team / Jira project key */
  badge?: string | null;
  /** Jira only — restricted project, rendered with a lock icon */
  is_private?: boolean;
  already_imported: boolean;
  project_id: number | null;
}

/** Neutral import request — mapped to `board_ids` / `list_ids` per provider. */
export interface IntegrationImportPayload {
  ids: string[];
  start_date?: string;
  deadline?: string;
}

export interface IntegrationImportedItem {
  id: string;
  name: string;
  /** optional short label next to the name (Jira project key) */
  badge?: string | null;
  project_id: number;
  created: boolean;
  tasks_created: number;
  tasks_updated: number;
  tasks_skipped: number;
  /** monday `items_truncated` / ClickUp + Asana + Jira `tasks_truncated` */
  truncated: boolean;
  /** monday `webhooks_registered` / the others `webhook_registered` */
  webhook_registered: boolean;
}

export interface IntegrationSkippedItem {
  id: string;
  reason: string;
}

export interface IntegrationUnmatchedUser {
  id: string;
  name: string;
  /** null when the provider withholds it — Jira hides emails behind Atlassian's privacy settings (§13.3) */
  email: string | null;
}

export interface IntegrationImportResult {
  imported: IntegrationImportedItem[];
  skipped: IntegrationSkippedItem[];
  unmatched_users: IntegrationUnmatchedUser[];
  remaining_ids?: string[];
}

/* ---- Slack wire shapes (slack spec §2.4) ----
 * Slack tokens never expire — there is deliberately no `token_expiry` field
 * on either section, and never-connected sections collapse to
 * `{ status, connected }` with no other keys, so everything else is optional.
 */

/** Company-wide Slack toggles (§3) — present whenever a workspace row exists,
 *  even in `revoked`/`disconnected` states (settings survive reconnects). */
export interface SlackWorkspaceSettings {
  notify_events: boolean;
  notify_dm: boolean;
  /** company-wide kill switch — off means no member's status is synced */
  status_sync: boolean;
  /** lead time in minutes for the pre-event reminder DM, 1–1440 */
  reminder_minutes: number;
}

export interface SlackWorkspaceStatus {
  status: IntegrationConnectionStatus;
  connected: boolean;
  team_id?: string;
  team_name?: string;
  settings?: SlackWorkspaceSettings;
  /** app user id of the installing admin */
  connected_by?: number;
  last_synced_at?: string | null;
  disconnected_at?: string | null;
}

export interface SlackPersonalStatus {
  status: IntegrationConnectionStatus;
  connected: boolean;
  slack_user_id?: string;
  /** the member's own toggle — effective sync also needs the company switch */
  status_sync?: boolean;
  last_synced_at?: string | null;
  disconnected_at?: string | null;
}

/**
 * GET /slack/status — a two-section object, NOT the flat provider shape used
 * by monday/Trello/etc. `workspace` reflects the company; `personal` reflects
 * the requesting user only.
 */
export interface SlackStatusResponse {
  provider: "slack";
  workspace: SlackWorkspaceStatus;
  personal: SlackPersonalStatus;
}

/* ---- monday.com wire shapes (spec §4.5–§4.7) ---- */

export interface MondayBoard {
  id: string;
  name: string;
  description: string | null;
  items_count: number;
  workspace: { id: string; name: string } | null;
  already_imported: boolean;
  project_id: number | null;
}

export interface MondayImportedBoard {
  board_id: string;
  board_name: string;
  project_id: number;
  created: boolean;
  tasks_created: number;
  tasks_updated: number;
  tasks_skipped: number;
  items_truncated: boolean;
  webhooks_registered: boolean;
}

export interface MondayImportResult {
  imported: MondayImportedBoard[];
  skipped_boards: { board_id: string; reason: string }[];
  unmatched_monday_users: IntegrationUnmatchedUser[];
  remaining_board_ids?: string[];
}

/* ---- ClickUp wire shapes (spec §11.2–§11.3) ---- */

export interface ClickUpList {
  id: string;
  name: string;
  task_count: number;
  workspace: { id: string; name: string } | null;
  space: { id: string; name: string } | null;
  folder: { id: string; name: string } | null;
  already_imported: boolean;
  project_id: number | null;
}

export interface ClickUpImportedList {
  list_id: string;
  list_name: string;
  project_id: number;
  created: boolean;
  tasks_created: number;
  tasks_updated: number;
  tasks_skipped: number;
  tasks_truncated: boolean;
  webhook_registered: boolean;
}

export interface ClickUpImportResult {
  imported: ClickUpImportedList[];
  skipped_lists: { list_id: string; reason: string }[];
  unmatched_clickup_users: IntegrationUnmatchedUser[];
  remaining_list_ids?: string[];
}

/* ---- Asana wire shapes (spec §12.2–§12.3) ---- */

export interface AsanaProject {
  id: string;
  name: string;
  workspace: { id: string; name: string } | null;
  /** plain string, null in personal workspaces */
  team: string | null;
  already_imported: boolean;
  project_id: number | null;
}

export interface AsanaImportedProject {
  project_gid: string;
  project_name: string;
  project_id: number;
  created: boolean;
  tasks_created: number;
  tasks_updated: number;
  tasks_skipped: number;
  tasks_truncated: boolean;
  webhook_registered: boolean;
}

export interface AsanaImportResult {
  imported: AsanaImportedProject[];
  skipped_projects: { project_gid: string; reason: string }[];
  unmatched_asana_users: IntegrationUnmatchedUser[];
  remaining_project_gids?: string[];
}

/* ---- Jira wire shapes (spec §13.2–§13.3) ---- */

export interface JiraProject {
  /** composite `"<cloudId>:<projectId>"` — opaque, never split in the UI */
  id: string;
  /** project key, e.g. "ENG" */
  key: string;
  name: string;
  is_private: boolean;
  /** the Atlassian site the project lives on — used for group headers */
  site: { id: string; name: string; url: string } | null;
  already_imported: boolean;
  project_id: number | null;
}

export interface JiraImportedProject {
  /** the composite id that was imported */
  project_id_external: string;
  project_key: string;
  project_name: string;
  /** the app's own project id */
  project_id: number;
  created: boolean;
  tasks_created: number;
  tasks_updated: number;
  tasks_skipped: number;
  tasks_truncated: boolean;
  webhook_registered: boolean;
}

export interface JiraImportResult {
  imported: JiraImportedProject[];
  /** note: skipped rows carry the composite id under `project_id` */
  skipped_projects: { project_id: string; reason: string }[];
  unmatched_jira_users: IntegrationUnmatchedUser[];
  remaining_project_ids?: string[];
}

/* ---- Trello wire shapes (trello spec §2.5–§2.7) ---- */

export interface TrelloBoard {
  /** canonical 24-hex board id — passed to /import as-is */
  id: string;
  name: string;
  /** null for boards outside any workspace; the name itself is also nullable */
  workspace: { id: string; name: string | null } | null;
  already_imported: boolean;
  project_id: number | null;
}

export interface TrelloImportedBoard {
  board_id: string;
  board_name: string;
  project_id: number;
  created: boolean;
  tasks_created: number;
  tasks_updated: number;
  tasks_skipped: number;
  tasks_truncated: boolean;
  webhook_registered: boolean;
}

export interface TrelloImportResult {
  imported: TrelloImportedBoard[];
  skipped_boards: { board_id: string; reason: string }[];
  /** `email` is always null — Trello never reveals member emails (§1) */
  unmatched_trello_users: IntegrationUnmatchedUser[];
  remaining_board_ids?: string[];
}

/* =========================
 * Event Management
 * ========================= */
export type EventConferenceProvider = "google_meet" | "microsoft_teams" | null;
export type EventSyncTarget = "google" | "microsoft";
export type EventSyncStatus =
  | "not_requested"
  | "pending_connection"
  | "pending"
  | "processing"
  | "synced"
  | "failed";

export interface EventOrganizerSync {
  user_id: number;
  status: EventSyncStatus;
  calendar_link: string | null;
  meeting_link: string | null;
  last_error: string | null;
  synced_at: string | null;
  updated_at: string | null;
}

export interface EventMemberSyncOverview {
  user_id: number;
  name: string;
  email: string;
  image: string | null;
  status: EventSyncStatus;
  is_connected: boolean;
  is_organizer: boolean;
  calendar_link: string | null;
  meeting_link: string | null;
  last_error: string | null;
  synced_at: string | null;
  updated_at: string | null;
}

export interface EventGoogleSyncOverview {
  enabled: boolean;
  counts: {
    total_assigned: number;
    pending_connection: number;
    pending: number;
    processing: number;
    synced: number;
    failed: number;
  };
  organizer: EventOrganizerSync | null;
  members: EventMemberSyncOverview[];
}

export interface EventMicrosoftSyncOverview {
  enabled: boolean;
  counts?: {
    total_assigned: number;
    pending_connection: number;
    pending: number;
    processing: number;
    synced: number;
    failed: number;
  };
  organizer?: EventOrganizerSync | null;
  members?: EventMemberSyncOverview[];
  status: EventSyncStatus;
  calendar_link: string | null;
  meeting_link: string | null;
  last_error: string | null;
  synced_at: string | null;
  updated_at: string | null;
}

export interface EventSyncOverview {
  google: EventGoogleSyncOverview;
  microsoft: EventMicrosoftSyncOverview;
}

export interface EventAssignUser {
  user: {
    id: number;
    name: string;
    image: string | null;
    email: string;
  };
}

export interface EventCreatedBy {
  id: number;
  name: string;
  image: string | null;
  email: string;
}

export interface IEvent {
  id: number;
  name: string;
  note: string;
  start_time: string;
  end_time: string;
  meeting_link: string | null;
  meeting_provider: EventConferenceProvider;
  sync_targets: EventSyncTarget[];
  company_id: number;
  created_by: number;
  createdBy: EventCreatedBy;
  eventAssigns: EventAssignUser[];
  eventExternalSyncs?: any[];
  eventUserIntegrationSyncs?: any[];
  sync_overview: EventSyncOverview;
}

export interface INotificationCount {
  by_reason: {
    event: number;
    leave: number;
    project: number;
    task: number;
    unusual_activity: number;
  };
  summary: {
    all: number;
    read: number;
    unread: number;
  };
}

export interface AddTimeEntryPayload {
  project_id: number;
  start_time: string;
  end_time: string;
  task_id?: number;
  note?: string;
  user_id: number;
}
