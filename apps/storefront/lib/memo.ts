import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";

type Entry<T> = {
  value: Promise<T>;
  /** Until then the answer is fresh */
  expires: number;
  /** Until then an expired answer may still be served while a fresh one loads in the background */
  staleUntil: number;
  settled: boolean;
  refreshing: boolean;
};

/** Seconds catalogue data (paintings, payment methods) counts as fresh. 0 turns the cache off (automated tests). */
export const CATALOG_TTL_SECONDS = Number(process.env.CATALOG_CACHE_SECONDS ?? 30);
/** How long an expired answer may still be shown (instantly) while the fresh one is fetched in the background. */
const STALE_SECONDS = 60 * 60;

const entries = new Map<string, Entry<unknown>>();

/** Cache tag of everything stored with { shared: true } */
export const SHARED_TAG = "catalog";

type Options = {
  /**
   * Also keep the answer in Next.js' data cache, which every server instance shares and which survives restarts
   * (on Vercel: across all functions and deployments of a region). A visitor then almost never waits for the
   * backend, not even on a freshly started instance or while the backend container is still starting.
   */
  shared?: boolean;
};

function load<T>(key: string, loader: () => Promise<T>, ttlSeconds: number): Entry<T> {
  const now = Date.now();
  const entry: Entry<T> = {
    value: loader(),
    expires: now + ttlSeconds * 1000,
    staleUntil: now + (ttlSeconds + STALE_SECONDS) * 1000,
    settled: false,
    refreshing: false,
  };
  entry.value.then(
    () => {
      entry.settled = true;
    },
    () => {
      if (entries.get(key) === entry) entries.delete(key);
    },
  );
  return entry;
}

/**
 * Remembers the answer of a slow backend call in the server's memory ("stale-while-revalidate").
 * Every visitor gets the same catalogue, so a page view almost never waits for Medusa: a fresh answer is reused,
 * an expired one is shown at once while the new one loads in the background. A failed request is not remembered.
 */
export function remember<T>(
  key: string,
  load_: () => Promise<T>,
  ttlSeconds = CATALOG_TTL_SECONDS,
  { shared = false }: Options = {},
): Promise<T> {
  if (ttlSeconds <= 0) return load_();
  const loader = shared ? unstable_cache(load_, ["bea", key], { revalidate: ttlSeconds, tags: [SHARED_TAG] }) : load_;
  const now = Date.now();
  const hit = entries.get(key) as Entry<T> | undefined;

  if (hit && hit.expires > now) return hit.value;
  if (hit && hit.settled && hit.staleUntil > now) {
    if (!hit.refreshing) {
      hit.refreshing = true;
      const next = load(key, loader, ttlSeconds);
      // Swap in the new answer only once it arrived; on failure keep serving the old one.
      next.value.then(
        () => entries.set(key, next),
        () => {
          hit.refreshing = false;
        },
      );
    }
    return hit.value;
  }

  const entry = load(key, loader, ttlSeconds);
  entries.set(key, entry);
  return entry.value;
}

/** Drops remembered answers, e.g. after an order changed the stock. Without a prefix, everything. */
export function forget(prefix = "") {
  for (const key of entries.keys()) if (key.startsWith(prefix)) entries.delete(key);
}

/** Expires the shared (data cache) copies too. Only callable from a server action or route handler. */
export function forgetShared() {
  try {
    revalidateTag(SHARED_TAG, { expire: 0 });
  } catch {
    // Outside a request (scripts, tests) there is no data cache to clear.
  }
}
