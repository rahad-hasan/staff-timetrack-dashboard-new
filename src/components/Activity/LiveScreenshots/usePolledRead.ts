"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** The longest a failing read is spaced out to, unless its own interval is longer. */
const MAX_BACKOFF_MS = 30_000;
/** After a failed read, how long `readNow` is not followed: events must not turn an outage into a storm. */
const FAILED_PAUSE_MS = 5_000;

/**
 * A server-rendered read kept current in the browser. `read` runs every
 * `everyMs` while the tab is visible, again as soon as the tab comes back, at
 * once when the server rendered nothing (`seed` null), and whenever the
 * caller knows better than the clock (`readNow`: a realtime event said the
 * answer has changed). A failed read resolves to null: it keeps what is on
 * screen, the next one waits longer, and for a few seconds `readNow` is not
 * followed either.
 *
 * A new seed is a newer server render (a filter, a live refresh, a save). It
 * replaces the data and drops a read still in flight, whose answer may be
 * from before it.
 */
export function usePolledRead<T>(
  seed: T | null,
  read: (signal: AbortSignal) => Promise<T | null>,
  everyMs: number,
): [data: T | null, readNow: () => void] {
  const [state, setState] = useState({ seed, data: seed });
  // React's "adjust state when a prop changes": the old data is never painted.
  if (state.seed !== seed) setState({ seed, data: seed });

  const readRef = useRef(read);
  readRef.current = read;
  const nowRef = useRef<() => void>(() => undefined);
  const empty = state.data === null;

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let reading = false;
    /** Asked for while a read was in flight: that one may predate the change. */
    let again = false;
    let failures = 0;
    let failedAt = -Infinity;

    const tick = async () => {
      // Hidden: "visibilitychange" picks up again.
      if (document.visibilityState !== "visible") return;
      if (reading) return;
      clearTimeout(timer);
      reading = true;
      const data = await readRef.current(controller.signal);
      reading = false;
      if (controller.signal.aborted) return;
      if (data !== null) setState({ seed, data });
      failures = data === null ? failures + 1 : 0;
      if (data === null) failedAt = performance.now();
      if (again) {
        again = false;
        void tick();
        return;
      }
      timer = setTimeout(
        tick,
        Math.min(everyMs * 2 ** failures, Math.max(everyMs, MAX_BACKOFF_MS)),
      );
    };

    nowRef.current = () => {
      if (reading) again = true;
      else if (performance.now() - failedAt >= FAILED_PAUSE_MS) void tick();
    };
    if (empty) void tick();
    else timer = setTimeout(tick, everyMs);
    document.addEventListener("visibilitychange", tick);
    return () => {
      nowRef.current = () => undefined;
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [seed, everyMs, empty]);

  const readNow = useCallback(() => nowRef.current(), []);
  return [state.data, readNow];
}
