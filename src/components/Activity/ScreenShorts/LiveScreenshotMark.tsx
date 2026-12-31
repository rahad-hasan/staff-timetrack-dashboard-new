import { Radio } from "lucide-react";
import type { LiveScreenshotMark } from "@/types/type";

/*
 * How a live screenshot is told apart from the tracker's own captures it is
 * shown among: a chip on its tile, and a line in the viewer saying who asked.
 * Plain markup with one icon, usable from the grids and from the lazily
 * loaded viewers alike.
 */

/** On a tile; the tile positions it. */
export const LiveChip = ({ className = "" }: { className?: string }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-2xl bg-primary px-2 py-0.5 text-xs font-medium text-white shadow ${className}`}
  >
    <Radio size={12} aria-hidden />
    Live
  </span>
);

/** In a viewer's details panel, above the project. Nothing for a capture. */
export const LiveViewerNote = ({ live }: { live?: LiveScreenshotMark }) =>
  live ? (
    <div className="flex items-center gap-2 border-b border-white/10 bg-primary/20 px-4 py-2 text-primary">
      <Radio size={16} aria-hidden />
      <span className="text-[10px] font-black uppercase leading-none tracking-widest">
        Live screenshot
        {live.requested_by ? ` · asked by ${live.requested_by}` : ""}
      </span>
    </div>
  ) : null;
