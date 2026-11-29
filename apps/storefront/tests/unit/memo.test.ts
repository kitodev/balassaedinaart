import { afterEach, describe, expect, it, vi } from "vitest";
import { forget, remember } from "@/lib/memo";

afterEach(() => {
  forget();
  vi.useRealTimers();
});

describe("remember", () => {
  it("reuses the answer until it expires", async () => {
    vi.useFakeTimers();
    const load = vi.fn(async () => Math.random());
    const first = await remember("a", load, 30);
    expect(await remember("a", load, 30)).toBe(first);
    expect(load).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(31_000);
    await remember("a", load, 30);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("serves an expired answer at once and refreshes it in the background", async () => {
    vi.useFakeTimers();
    let version = 0;
    const load = vi.fn(async () => ++version);
    expect(await remember("s", load, 30)).toBe(1);
    vi.advanceTimersByTime(31_000);
    expect(await remember("s", load, 30)).toBe(1); // stale, no waiting
    await vi.runAllTimersAsync();
    expect(await remember("s", load, 30)).toBe(2); // the background refresh arrived
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("shares one request between concurrent callers", async () => {
    const load = vi.fn(async () => "x");
    await Promise.all([remember("b", load, 30), remember("b", load, 30)]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("does not remember failures", async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error("down")).mockResolvedValueOnce("ok");
    await expect(remember("c", load, 30)).rejects.toThrow("down");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(await remember("c", load, 30)).toBe("ok");
  });

  it("is off with a TTL of 0 and can be cleared by prefix", async () => {
    const load = vi.fn(async () => 1);
    await remember("d", load, 0);
    await remember("d", load, 0);
    expect(load).toHaveBeenCalledTimes(2);
    await remember("paintings:de", load, 30);
    forget("paintings:");
    await remember("paintings:de", load, 30);
    expect(load).toHaveBeenCalledTimes(4);
  });
});
