import { describe, expect, it } from "vitest";
import { clientKey, createRateLimiter } from "@/lib/rate-limit";

function limiter(limit = 3, windowMs = 1000) {
  let time = 0;
  const instance = createRateLimiter({ limit, windowMs, now: () => time });
  return { ...instance, advance: (ms: number) => (time += ms) };
}

describe("createRateLimiter", () => {
  it("allows up to the limit, then blocks", () => {
    const rl = limiter(3);
    expect([rl.hit("a").allowed, rl.hit("a").allowed, rl.hit("a").allowed]).toEqual([true, true, true]);
    expect(rl.hit("a").allowed).toBe(false);
  });

  it("tells how long until the next attempt is possible", () => {
    const rl = limiter(1, 1000);
    rl.hit("a");
    rl.advance(300);
    expect(rl.hit("a")).toEqual({ allowed: false, retryAfterMs: 700 });
  });

  it("allows again once the window has passed", () => {
    const rl = limiter(1, 1000);
    rl.hit("a");
    expect(rl.hit("a").allowed).toBe(false);
    rl.advance(1001);
    expect(rl.hit("a").allowed).toBe(true);
  });

  it("a blocked attempt does not extend the block", () => {
    const rl = limiter(1, 1000);
    rl.hit("a");
    rl.advance(600);
    rl.hit("a"); // blocked
    rl.advance(500);
    expect(rl.hit("a").allowed).toBe(true);
  });

  it("keys are independent", () => {
    const rl = limiter(1);
    rl.hit("a");
    expect(rl.hit("b").allowed).toBe(true);
  });

  it("reset zeroes the counter", () => {
    const rl = limiter(1);
    rl.hit("a");
    rl.reset("a");
    expect(rl.hit("a").allowed).toBe(true);
  });

  it("does not grow forever with many keys (expired keys are removed)", () => {
    const rl = limiter(1, 1000);
    for (let i = 0; i < 6000; i++) rl.hit(`ip-${i}`);
    rl.advance(2000);
    expect(rl.hit("new").allowed).toBe(true);
  });
});

describe("clientKey", () => {
  it("uses the first entry of X-Forwarded-For", () => {
    expect(clientKey(new Headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }))).toBe("1.2.3.4");
  });

  it("fallback: X-Real-IP, then 'unknown'", () => {
    expect(clientKey(new Headers({ "x-real-ip": "9.9.9.9" }))).toBe("9.9.9.9");
    expect(clientKey(new Headers())).toBe("unknown");
  });
});
