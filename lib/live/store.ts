"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { readCounty, readTonight, type AlertStamp } from "./parse";

/** loading = not answered yet (also what the server HTML shows); down = the request failed. */
export type Live<T> = { state: "loading" } | { state: "down" } | { state: "ok"; value: T };

/** Ask again after this long, the same rhythm as the alerts themselves. */
const FRESH_MS = 5 * 60_000;
/** An older answer than this is not shown any more: "no alert right now" from hours ago would mislead (same limit as lib/data/alerts). */
const KEEP_MS = 20 * 60_000;
/** Stop waiting after this long, so "Checking…" never hangs. The server gives NWS two 8-second tries. */
const GIVE_UP_MS = 25_000;
const LOADING = { state: "loading" } as const;

type Store<T> = { subscribe: (cb: () => void) => () => void; get: () => Live<T>; ask: () => void };

/** One request per address, shared by every part of the page that needs it. */
export function createStore<T>(url: string, read: (body: unknown) => T | null, now: () => number = Date.now): Store<T> {
  let current: Live<T> = LOADING;
  let answeredAt: number | null = null;
  let asking = false;
  const listeners = new Set<() => void>();
  const set = (next: Live<T>) => {
    current = next;
    listeners.forEach((cb) => cb());
  };
  return {
    subscribe(cb) {
      listeners.add(cb);
      return () => void listeners.delete(cb);
    },
    get: () => current,
    ask() {
      if (asking || (answeredAt !== null && now() - answeredAt < FRESH_MS)) return;
      asking = true;
      if (answeredAt !== null && now() - answeredAt > KEEP_MS) {
        answeredAt = null;
        set(LOADING);
      }
      fetch(url, { signal: AbortSignal.timeout(GIVE_UP_MS) })
        .then(async (res) => (res.ok ? read(await res.json()) : null))
        .catch(() => null)
        .then((value) => {
          asking = false;
          if (value !== null) {
            answeredAt = now();
            set({ state: "ok", value });
          } else if (current.state !== "ok") {
            // A good answer under 20 minutes old stays up instead.
            set({ state: "down" });
          }
        });
    },
  };
}

function useStore<T>(store: Store<T>): Live<T> {
  useEffect(() => {
    const again = () => {
      if (document.visibilityState === "visible") store.ask();
    };
    store.ask();
    // A tab left open, or a phone that lost signal, asks again when someone is looking.
    const timer = setInterval(again, FRESH_MS);
    window.addEventListener("online", again);
    document.addEventListener("visibilitychange", again);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", again);
      document.removeEventListener("visibilitychange", again);
    };
  }, [store]);
  return useSyncExternalStore(store.subscribe, store.get, useCallback((): Live<T> => LOADING, []));
}

const tonight = createStore("/api/alerts", readTonight);
const counties = new Map<string, Store<NonNullable<ReturnType<typeof readCounty>>>>();

function countyStore(fips: string) {
  let store = counties.get(fips);
  if (!store) {
    store = createStore(`/api/v1/county/${encodeURIComponent(fips)}`, readCounty);
    counties.set(fips, store);
  }
  return store;
}

/**
 * The check a page's own list was made from, when the server put that list in the page (front page, call list, brief).
 * The strip and the footer show this one, so a page never gives two different alert times.
 */
let pageStamp: AlertStamp | null = null;
const stampListeners = new Set<() => void>();
export function setPageStamp(next: AlertStamp | null) {
  pageStamp = next;
  stampListeners.forEach((cb) => cb());
}
const onStamp = (cb: () => void) => {
  stampListeners.add(cb);
  return () => void stampListeners.delete(cb);
};

/** For the strip and the footer: the page's own check if it has one, else tonight's. */
export function pickStamp(page: AlertStamp | null, live: ReturnType<typeof useTonight>): Live<AlertStamp> {
  if (page) return { state: "ok", value: page };
  return live.state === "ok" ? { state: "ok", value: { ...live.value, counties: live.value.counties.length } } : live;
}
export function useStamp(): Live<AlertStamp> {
  const live = useTonight();
  return pickStamp(useSyncExternalStore(onStamp, () => pageStamp, () => null), live);
}

/** Tonight's alerts for the whole country (header strip, footer, home page line, map text). */
export const useTonight = () => useStore(tonight);
/** One county's live parts: its alert, and which homes are inside the alert's own area. */
export const useCounty = (fips: string) => useStore(countyStore(fips));
