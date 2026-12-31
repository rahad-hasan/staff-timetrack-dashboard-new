"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { IAllScreenshot } from "@/types/type";
import EmptyTableLogo from "@/assets/empty_table.svg";
import ScreenshotImage, { EAGER_SCREENSHOT_TILES } from "./ScreenshotImage";
import { useAllScreenshotsLightbox } from "./ScreenshotLightbox";
import { LiveChip } from "./LiveScreenshotMark";
import ConfirmDialog from "@/components/Common/ConfirmDialog";
import DeleteIcon from "@/components/Icons/DeleteIcon";
import { deleteLiveShots } from "@/components/Activity/LiveScreenshots/deleteLiveShots";

/**
 * Tiles drawn at first, and added each time the end of the grid nears the
 * viewport: ten rows of the widest grid. A day is up to 1440 screenshots, and
 * drawing all of them at once was 2.6 MB of HTML and 16,000 elements to
 * hydrate for a page that shows eighteen. The lightbox still gets the whole
 * day, so its carousel is not limited to the tiles drawn so far.
 */
const TILE_WINDOW = 60;

/** How far below the viewport the next tiles are drawn: about five rows. */
const NEXT_TILES_MARGIN = "1200px 0px";

const AllScreenShorts = ({
  data,
  canDeleteLive,
  message,
}: {
  data: IAllScreenshot[] | undefined;
  /** May delete a live screenshot by itself (admin, manager, HR). */
  canDeleteLive: boolean;
  /** Shown in place of the empty-grid text: why the API refused the read. */
  message?: string;
}) => {
  // The lightbox lives above this view's error boundary, so a failed refresh
  // cannot close it (see ScreenshotLightbox).
  const openScreenshot = useAllScreenshotsLightbox(data);

  const total = data?.length ?? 0;
  const [drawn, setDrawn] = useState(TILE_WINDOW);
  const hasMore = drawn < total;
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hasMore) return;
    const marker = moreRef.current;
    if (!marker) return;
    if (typeof IntersectionObserver === "undefined") {
      setDrawn(total);
      return;
    }
    // Observed anew after every step (`drawn` is a dependency): an observer
    // reports once when it starts, so a marker still in range after the new
    // tiles are in keeps the grid growing until it is out of range.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setDrawn((count) => count + TILE_WINDOW);
        }
      },
      { rootMargin: NEXT_TILES_MARGIN },
    );
    observer.observe(marker);
    return () => observer.disconnect();
  }, [hasMore, drawn, total]);

  return (
    <>
      <div className="mt-3 grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
        {data?.slice(0, drawn).map((screenShort, index) => (
          <div key={screenShort?.id} className="mb-5">
            <div className="text-center space-y-1 mb-3">
              <h2 className="bg-[#F3F4F6] dark:bg-darkSecondaryBg py-1 rounded-full text-sm text-headingTextColor dark:text-darkTextPrimary">
                {screenShort?.project_name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-darkTextSecondary/60">
                {screenShort?.task_name ? screenShort?.task_name : "No Task"}
              </p>
            </div>
            <div className="relative flex-nowrap rounded-lg dark:bg-darkSecondaryBg ">
              <div
                className="relative w-full aspect-[4/2.3] overflow-hidden rounded-t-lg bg-gray-100 dark:bg-darkSecondaryBg cursor-pointer"
                onClick={() => openScreenshot(screenShort)}
              >
                <ScreenshotImage
                  src={screenShort?.image}
                  alt="screenshot"
                  fill
                  // The first rows fetch at once, the rest as they near the
                  // viewport (see ScreenshotImage `load`).
                  load={index < EAGER_SCREENSHOT_TILES ? "eager" : "near"}
                  className="object-cover transition-transform duration-300 hover:scale-[1.01]"
                />
              </div>

              {screenShort?.anomaly?.type && (
                <span className=" absolute top-1 left-1 text-xs px-2 py-0.5 rounded-2xl bg-[#ff4646cc] text-white">
                  {screenShort?.anomaly?.type}
                </span>
              )}
              {/* Never both: a live screenshot carries no anomaly verdict. */}
              {screenShort.live && <LiveChip className="absolute top-1 left-1" />}
              <span
                className={` absolute -top-2 -right-1.5 text-sm font-[500] shadow-md px-2 py-[1px] flex items-center justify-center rounded-2xl ${screenShort?.score > 49 ? "bg-green-400" : screenShort?.score > 15 ? "bg-yellow-500" : "bg-rose-500"} text-white `}
              >
                {screenShort?.score}%
              </span>

              <div className="px-3 py-3 border-x border-b border-borderColor dark:border-darkBorder rounded-b-lg">
                <div className="flex justify-between items-center">
                  <p className="text-sm text-subTextColor dark:text-darkTextSecondary">
                    {screenShort.format_time}
                  </p>
                  {/* The one picture here that can go on its own: a capture
                      is deleted with its 10-minute slot and that slot's time,
                      in the other view. */}
                  {canDeleteLive && screenShort.live && (
                    <ConfirmDialog
                      trigger={
                        <div className="text-rose-600 dark:text-rose-500 cursor-pointer">
                          <DeleteIcon size={16} />
                        </div>
                      }
                      title="Delete the live screenshot"
                      description="It is removed for everyone and cannot be brought back. No tracked time is deducted."
                      confirmText="Confirm"
                      cancelText="Cancel"
                      onConfirm={() => deleteLiveShots([screenShort.live!.id])}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      {hasMore && <div ref={moreRef} aria-hidden className="h-px" />}

      {data?.length === 0 && (
        <div className="h-24 text-center">
          <div
            className={` flex flex-col gap-2.5 items-center justify-center py-16 `}
          >
            <Image
              src={EmptyTableLogo}
              alt="table empty"
              width={120}
              height={120}
            />
            <p className=" sm:text-lg">
              {message || "No Screenshots Available"}
            </p>
          </div>
        </div>
      )}
      {/* </div>
            ))} */}
    </>
  );
};

export default AllScreenShorts;
