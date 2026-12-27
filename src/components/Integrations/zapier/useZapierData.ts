"use client";

import { readLiveJson } from "@/lib/readLiveJson";
import type { IResponse } from "@/types/type";
import type { ZapierConnection, ZapierSubscription } from "@/types/zapier";
import type { QueryParams } from "@/utils/buildQuery";
import { useCallback, useEffect, useRef, useState } from "react";

/** Re-read on window focus once the data is this old (as the Slack panels do). */
const STALE_ON_FOCUS_MS = 30_000;

export const ZAPS_PAGE_SIZE = 10;

export interface LiveRead<T> {
    response: IResponse<T> | null;
    /** true until the first answer, and during a non-silent re-read */
    loading: boolean;
    error: string | null;
    refetch: (options?: { silent?: boolean }) => Promise<void>;
}

/**
 * One GET route handler, read on mount, again whenever `query` changes, on
 * `refetch()` and on window focus once stale. Only the newest read may land,
 * and a superseded one is aborted. A failed re-read keeps the last answer on
 * screen (with `error` set) instead of blanking the list.
 */
function useLiveRead<T>(
    path: string,
    query: QueryParams,
    failure: string,
): LiveRead<T> {
    const [response, setResponse] = useState<IResponse<T> | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const queryKey = JSON.stringify(query);
    const queryRef = useRef(query);
    queryRef.current = query;
    const seqRef = useRef(0);
    const abortRef = useRef<AbortController | null>(null);
    const lastReadRef = useRef(0);

    const refetch = useCallback(
        async ({ silent = false } = {}) => {
            const seq = ++seqRef.current;
            abortRef.current?.abort();
            const controller = new AbortController();
            abortRef.current = controller;
            lastReadRef.current = Date.now();
            if (!silent) setLoading(true);
            const res = await readLiveJson<T>(path, {
                query: queryRef.current,
                signal: controller.signal,
            });
            if (seq !== seqRef.current) return;
            if (res?.success) {
                setResponse(res);
                setError(null);
            } else {
                setError(failure);
            }
            setLoading(false);
        },
        // A new query is a new read: `queryKey` stands for `query`, which is
        // read through the ref (callers build an equal object every render).
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [path, queryKey, failure],
    );

    useEffect(() => {
        void refetch();
        return () => {
            seqRef.current += 1;
            abortRef.current?.abort();
        };
    }, [refetch]);

    useEffect(() => {
        const onFocus = () => {
            if (Date.now() - lastReadRef.current > STALE_ON_FOCUS_MS) {
                void refetch({ silent: true });
            }
        };
        window.addEventListener("focus", onFocus);
        return () => window.removeEventListener("focus", onFocus);
    }, [refetch]);

    return { response, loading, error, refetch };
}

/** An admin gets the company's connections, anyone else their own. */
export const useZapierConnections = (includeRevoked: boolean) =>
    useLiveRead<ZapierConnection[]>(
        "/api/zapier/keys",
        { include_revoked: includeRevoked ? "true" : undefined },
        "Couldn't load the Zapier connections.",
    );

/** §2.6 — paged; an admin gets the company's zaps, anyone else their own. */
export const useZapierSubscriptions = (includeEnded: boolean, page: number) =>
    useLiveRead<ZapierSubscription[]>(
        "/api/zapier/subscriptions",
        {
            include_ended: includeEnded ? "true" : undefined,
            page,
            limit: ZAPS_PAGE_SIZE,
        },
        "Couldn't load the connected zaps.",
    );
