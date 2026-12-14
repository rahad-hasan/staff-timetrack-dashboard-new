/**
 * "Keep idle time": what the desktop tracker does with an idle span longer
 * than the idle limit when the member comes back. Stored on
 * `Company.idle_time_policy` (the default for everyone) and, as a per-member
 * override, on `User.idle_time_policy` (null = follow the company).
 *
 * The values are the API's `IdleTimePolicy` enum and must match it exactly:
 * the PATCH routes reject anything else with a 400.
 */
export const IDLE_TIME_POLICY_VALUES = [
  "prompt",
  "always_keep",
  "always_discard",
] as const;

export type IdleTimePolicy = (typeof IDLE_TIME_POLICY_VALUES)[number];

export const IDLE_TIME_POLICY_OPTIONS: ReadonlyArray<{
  value: IdleTimePolicy;
  label: string;
  description: string;
}> = [
  {
    value: "prompt",
    label: "Ask the member",
    description:
      "Members choose to keep or discard their idle time when they return.",
  },
  {
    value: "always_keep",
    label: "Always keep",
    description:
      "Idle time is counted automatically, long absences included. Members are told when they return.",
  },
  {
    value: "always_discard",
    label: "Always discard",
    description:
      "Idle time is removed automatically, with its screenshots and app activity. Members are told when they return.",
  },
];

export const idleTimePolicyLabel = (value: IdleTimePolicy | null | undefined) =>
  IDLE_TIME_POLICY_OPTIONS.find((o) => o.value === value)?.label ??
  IDLE_TIME_POLICY_OPTIONS[0].label;

export const idleTimePolicyDescription = (
  value: IdleTimePolicy | null | undefined,
) =>
  IDLE_TIME_POLICY_OPTIONS.find((o) => o.value === value)?.description ??
  IDLE_TIME_POLICY_OPTIONS[0].description;
