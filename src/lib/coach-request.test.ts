import { afterEach, describe, expect, it, vi } from "vitest";
import { coachSourceSignal, fetchCoachModel } from "./coach-request";
afterEach(() => vi.unstubAllGlobals());

describe("coach request deadlines", () => {
  it("keeps a healthy model stream alive after connection headers arrive", async () => {
    let signal: AbortSignal | undefined;
    vi.stubGlobal("fetch", vi.fn(async (_url, init) => {
      signal = init.signal;
      return new Response("reply");
    }));
    await fetchCoachModel("https://example.com", {}, 10);
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(signal?.aborted).toBe(false);
  });
  it("aborts a stalled source instead of waiting indefinitely", async () => {
    const signal = coachSourceSignal(undefined, 10);
    await new Promise<void>(resolve => signal.addEventListener("abort", () => resolve(), { once: true }));
    expect(signal.aborted).toBe(true);
    expect(signal.reason.name).toBe("TimeoutError");
  });
  it("respects the user's stop action immediately", () => {
    const controller = new AbortController();
    const signal = coachSourceSignal(controller.signal);
    controller.abort();
    expect(signal.aborted).toBe(true);
  });
});