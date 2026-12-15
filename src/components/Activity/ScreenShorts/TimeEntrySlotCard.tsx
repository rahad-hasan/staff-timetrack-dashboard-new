import { Clock3, ImageOff, PencilLine } from "lucide-react";
import { TTimelineTimeSlot } from "@/types/type";

/**
 * A 10-minute slot that holds worked time but no screenshot: a manual time
 * entry, or tracked time whose screenshot never arrived. Laid out like the
 * screenshot card beside it (project, image, time, minutes) so the hour reads
 * as one row, with a fixed illustration in place of the screenshot.
 *
 * The illustration is markup and two icons, not an image file: nothing to
 * download or decode, and it follows the dark theme. There is no delete and
 * no lightbox: there is no screenshot to delete or open (a manual entry is
 * changed from the timesheet).
 */
const TimeEntrySlotCard = ({ slot }: { slot: TTimelineTimeSlot }) => {
  const { manual, project_name, task_name } = slot.time_entry;
  const label = manual ? "Manual time" : "No screenshot";

  return (
    <div className="mb-5">
      <div className="text-center space-y-1 mb-2">
        <h2 className="bg-darkTextPrimary dark:bg-darkSecondaryBg py-1 rounded-full text-sm text-headingTextColor dark:text-darkTextPrimary">
          {project_name}
        </h2>
        <p className="text-xs text-slate-500 dark:text-darkTextSecondary/60">
          {task_name || "No Task"}
        </p>
      </div>
      <div className="relative dark:bg-darkSecondaryBg overflow-hidden rounded-lg">
        <div
          role="img"
          aria-label={
            manual
              ? "Time added manually, no screenshot"
              : "Time tracked, no screenshot was taken"
          }
          className="relative w-full aspect-[4/2.2] overflow-hidden rounded-t-lg border-x border-t border-borderColor dark:border-darkBorder bg-linear-to-br from-bgSecondary to-[#e9eff6] dark:from-darkTertiaryBg dark:to-darkSecondaryBg"
        >
          {/* Ruled like a timesheet page. */}
          <div
            aria-hidden
            className="absolute inset-0 opacity-70 bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_19px,var(--color-borderColor)_19px,var(--color-borderColor)_20px)] dark:opacity-40 dark:bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_19px,var(--color-darkBorder)_19px,var(--color-darkBorder)_20px)]"
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex items-center gap-3 rounded-xl border border-borderColor dark:border-darkBorder bg-bgPrimary/95 dark:bg-darkPrimaryBg/90 px-4 py-3 shadow-sm">
              <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Clock3 size={22} strokeWidth={1.75} />
                <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-bgPrimary dark:bg-darkPrimaryBg text-subTextColor dark:text-darkTextSecondary ring-1 ring-borderColor dark:ring-darkBorder">
                  {manual ? (
                    <PencilLine size={11} strokeWidth={2} />
                  ) : (
                    <ImageOff size={11} strokeWidth={2} />
                  )}
                </span>
              </span>
              <span aria-hidden className="space-y-1.5">
                <span className="block h-1.5 w-16 rounded-full bg-borderColor dark:bg-darkBorder" />
                <span className="block h-1.5 w-10 rounded-full bg-borderColor/70 dark:bg-darkBorder/70" />
              </span>
            </div>
          </div>
        </div>
        <span className="absolute left-1/2 -translate-x-1/2 -translate-y-[65%] text-[10px] sm:text-xs px-3 py-1 font-semibold rounded-xl shadow bg-white text-headingTextColor/70 dark:bg-darkPrimaryBg dark:text-darkTextPrimary/60 whitespace-nowrap">
          {label}
        </span>

        <div className="p-3 space-y-3 border-x border-b border-borderColor dark:border-darkBorder rounded-b-lg">
          <div className="flex justify-between items-center">
            <p className="text-xs sm:text-sm font-normal text-subTextColor dark:text-slate-200">
              {slot.format_from_time} - {slot.format_to_time}
            </p>
            {/* The height of the screenshot card's delete icon, so the rows line up. */}
            <span className="h-4 w-4" aria-hidden />
          </div>

          {/* No activity was measured: an empty track where the score bar is. */}
          <div className="h-1.5 rounded-full bg-[repeating-linear-gradient(90deg,var(--color-borderColor)_0,var(--color-borderColor)_6px,transparent_6px,transparent_10px)] dark:bg-[repeating-linear-gradient(90deg,var(--color-darkBorder)_0,var(--color-darkBorder)_6px,transparent_6px,transparent_10px)]" />

          <p className="text-xs text-subTextColor dark:text-darkTextSecondary text-center">
            {slot.total_duration} minutes
          </p>
        </div>
      </div>
    </div>
  );
};

export default TimeEntrySlotCard;
