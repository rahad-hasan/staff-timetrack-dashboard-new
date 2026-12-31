"use client";

import { Camera, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { requestLiveScreenshot } from "@/actions/live-screenshots/action";
import { ScreenshotViewer } from "@/components/Activity/ScreenShorts/ScreenshotLightbox";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { actionErrorMessage } from "@/lib/actionErrors";
import {
  LIVE_SHOT_EVENTS,
  LIVE_SHOT_FAIL_REASONS,
} from "@/lib/liveScreenshots";
import { readLiveJson } from "@/lib/readLiveJson";
import { loadSocket } from "@/socket/loadSocket";
import type {
  LiveShotAvailability,
  LiveShotRequest,
} from "@/types/liveScreenshot";
import type { TTimelineDetail } from "@/types/type";
import { usePolledRead } from "./usePolledRead";

/**
 * The socket says at once when the member's timer starts or stops, and when
 * the desktop app has answered. These reads are what is left without it (a
 * connection that is down, an event that was missed), and what keeps the
 * day's limit current.
 */
const AVAILABILITY_POLL_MS = 60_000;
/** The desktop app needs a moment to take and upload the picture. */
const FIRST_ANSWER_POLL_MS = 1_500;
const ANSWER_POLL_MS = 2_000;
/** A request lives a minute; the API still takes a picture that comes just after. */
const FOLLOW_MS = 75_000;

const ASK_FAILED = "Could not ask for a live screenshot. Please try again.";

const readAvailability = async (userId: number, signal: AbortSignal) => {
  const res = await readLiveJson<LiveShotAvailability>(
    "/api/live-screenshots/availability",
    { query: { user_id: userId }, signal },
  );
  return res?.data ?? null;
};

/** Why the button is there but cannot be pressed, if so. */
const unavailableBecause = ({ supported, remaining }: LiveShotAvailability) => {
  if (!supported) {
    return "This member's desktop app needs an update before it can take live screenshots.";
  }
  if (remaining === 0) {
    return "Today's live screenshots of this member are used up. More after midnight.";
  }
  return null;
};

interface LiveScreenshotButtonProps {
  /** Whose screen: the member the page shows. */
  userId: number;
  /** The server's read of whether they can be asked; null when it failed. */
  seed: LiveShotAvailability | null;
  /** The zone the page's times are written in. */
  zone: string;
}

/**
 * "Live screenshot" on the screenshots page: asks the desktop app of the
 * member on screen for a picture of their screen as it is now. Shown only
 * while that member's timer runs (the server component above it has already
 * settled the viewer's role and the company's plan). It appears and goes with
 * the member's timer, and the picture opens as the desktop app delivers it:
 * both are told over the app's socket, with a slow read behind each in case
 * the socket is not there.
 *
 * The picture is one of that day's screenshots from the moment it is taken:
 * it opens here in the full view at once, and the day behind it renders again
 * with it in its place.
 *
 * Rendered in the page's header, outside the boundary a filter change
 * remounts: a request made here is followed to its answer whatever the grid
 * does meanwhile.
 */
const LiveScreenshotButton = ({
  userId,
  seed,
  zone,
}: LiveScreenshotButtonProps) => {
  const router = useRouter();
  const [availability, readAvailabilityNow] = usePolledRead(
    seed,
    (signal) => readAvailability(userId, signal),
    AVAILABILITY_POLL_MS,
  );
  const [asking, setAsking] = useState(false);
  /** The request whose answer is awaited. */
  const [pending, setPending] = useState<number | null>(null);
  const [taken, setTaken] = useState<TTimelineDetail | null>(null);
  /** Reads the awaited request now; set while one is followed. */
  const readAnswerNow = useRef<() => void>(() => undefined);

  // What the page shows of the member's timer, for the listener below.
  const shown = useRef({ userId, tracking: availability?.tracking ?? null });
  shown.current = { userId, tracking: availability?.tracking ?? null };

  useEffect(() => {
    // The company's running timers, on every start and stop. Only a change of
    // THIS member's costs a read; everybody else's is one lookup.
    const onActiveUsers = (active: Record<string, unknown> | null) => {
      const { userId: member, tracking } = shown.current;
      // Nothing read yet (the first read failed): its retry is on its way.
      if (tracking !== null && Boolean(active?.[member]) !== tracking) {
        readAvailabilityNow();
      }
    };
    const onAnswered = () => readAnswerNow.current();

    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    // Loaded by the shell already (SocketProvider); the same connection.
    loadSocket().then(
      ({ socket }) => {
        if (cancelled) return;
        socket.on(LIVE_SHOT_EVENTS.ACTIVE_USERS, onActiveUsers);
        socket.on(LIVE_SHOT_EVENTS.ANSWERED, onAnswered);
        unsubscribe = () => {
          socket.off(LIVE_SHOT_EVENTS.ACTIVE_USERS, onActiveUsers);
          socket.off(LIVE_SHOT_EVENTS.ANSWERED, onAnswered);
        };
      },
      // Reported by SocketProvider; the reads above carry on without it.
      () => undefined,
    );
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [readAvailabilityNow]);

  const settle = useCallback(
    (shot: LiveShotRequest | null) => {
      setPending(null);
      if (shot?.status === "completed" && shot.screenshot) {
        setTaken(shot.screenshot);
        // The picture joins the day's screenshots (and the button's own first
        // read comes with the render).
        router.refresh();
        return;
      }
      toast.error("No live screenshot", {
        description: LIVE_SHOT_FAIL_REASONS[shot?.fail_reason ?? "no_answer"],
      });
      // Nothing for the day to show: only the member's place in the daily
      // limit came back.
      readAvailabilityNow();
    },
    [router, readAvailabilityNow],
  );

  useEffect(() => {
    if (pending === null) return;
    const controller = new AbortController();
    const giveUpAt = performance.now() + FOLLOW_MS;
    let timer: ReturnType<typeof setTimeout>;
    let reading = false;
    /** The answer was announced while a read was in flight, which may predate it. */
    let again = false;

    const read = async () => {
      if (reading) {
        again = true;
        return;
      }
      clearTimeout(timer);
      reading = true;
      const res = await readLiveJson<LiveShotRequest>(
        `/api/live-screenshots/${pending}`,
        { query: { timezone: zone }, signal: controller.signal },
      );
      reading = false;
      if (controller.signal.aborted) return;
      const shot = res?.data;
      if (shot && shot.status !== "pending") return settle(shot);
      // Still on its way, or a read that failed: the next one may get through.
      if (performance.now() >= giveUpAt) return settle(null);
      timer = setTimeout(read, again ? 0 : ANSWER_POLL_MS);
      again = false;
    };

    readAnswerNow.current = () => void read();
    timer = setTimeout(read, FIRST_ANSWER_POLL_MS);
    return () => {
      readAnswerNow.current = () => undefined;
      controller.abort();
      clearTimeout(timer);
    };
  }, [pending, zone, settle]);

  const ask = async () => {
    setAsking(true);
    try {
      const res = await requestLiveScreenshot(userId);
      if (res?.success && res.data) {
        setPending(res.data.id);
        return;
      }
      toast.error(res?.message || ASK_FAILED);
      // The API said no: what the button shows is older than its answer. A
      // plan or a role that lost the feature takes the button off the page.
      if (res?.statusCode === 403) router.refresh();
      else if (res?.statusCode && res.statusCode < 500) readAvailabilityNow();
    } catch (error) {
      toast.error(actionErrorMessage(error, ASK_FAILED));
    } finally {
      setAsking(false);
    }
  };

  const waiting = asking || pending !== null;
  const reason = availability ? unavailableBecause(availability) : null;
  const remaining = availability?.remaining ?? null;

  return (
    <>
      {(availability?.tracking || waiting) && (
        <Tooltip>
          <TooltipTrigger asChild>
            {/* A disabled button fires no pointer events: the tooltip is the span's. */}
            <span className="inline-flex" tabIndex={reason ? 0 : undefined}>
              <Button
                type="button"
                variant="outline2"
                className="h-10 dark:text-darkTextPrimary"
                disabled={waiting || reason !== null}
                aria-busy={waiting}
                onClick={ask}
              >
                {waiting ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : (
                  <Camera aria-hidden />
                )}
                {waiting ? "Capturing…" : "Live Screenshot"}
                {!waiting && remaining !== null && remaining > 0 && (
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    {remaining} left
                  </span>
                )}
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent className="max-w-64">
            {reason ??
              (waiting
                ? "Waiting for the member's desktop app…"
                : "Take a picture of this member's screen as it is right now")}
          </TooltipContent>
        </Tooltip>
      )}
      <ScreenshotViewer screenshot={taken} onClose={() => setTaken(null)} />
    </>
  );
};

export default LiveScreenshotButton;
