import { beforeEach, describe, expect, it } from "vitest";
import { createCoachFetch, resetCoachCooldowns, type CoachRoute } from "./coach-fetch";

const GATEWAY = "https://gateway.example/v1beta";
const DIRECT = "https://google.example/v1beta";
const url = (model: string) => `${GATEWAY}/models/${model}:streamGenerateContent?alt=sse`;
const reply = (status: number, body = "{}") => new Response(body, { status });

function setup(responses: Record<string, Response[]>, routes: CoachRoute[], models = ["m1", "m2"]) {
  const calls: string[] = [];
  const doFetch = async (target: string, init: RequestInit) => {
    const model = /models\/([^:]+):/.exec(target)![1]!;
    const key = new Headers(init.headers).get("x-goog-api-key") ?? "";
    calls.push(`${model}|${key}`);
    const queue = responses[`${model}|${key}`] ?? responses[model] ?? [];
    return queue.shift() ?? reply(200, "ok");
  };
  const coachFetch = createCoachFetch({ routes, models, gatewayUrl: GATEWAY, directUrl: DIRECT, signal: new AbortController().signal, doFetch, sleep: async () => {} });
  return { calls, coachFetch };
}

describe("coach fetch resilience", () => {
  beforeEach(() => resetCoachCooldowns());

  it("retries a busy model and then succeeds", async () => {
    const { calls, coachFetch } = setup({ m1: [reply(503)] }, [{ direct: true, key: "keyAAAA" }]);
    const res = await coachFetch(url("m1"), {});
    expect(res.status).toBe(200);
    expect(calls).toEqual(["m1|keyAAAA", "m1|keyAAAA"]);
  });

  it("falls back to the next model when the first stays busy", async () => {
    const { calls, coachFetch } = setup({ m1: [reply(503), reply(503)] }, [{ direct: true, key: "keyAAAA" }]);
    const res = await coachFetch(url("m1"), {});
    expect(res.status).toBe(200);
    expect(calls.at(-1)).toBe("m2|keyAAAA");
  });

  it("moves to the next key when one hits its quota", async () => {
    const { calls, coachFetch } = setup({ "m1|keyAAAA": [reply(429)] }, [{ direct: true, key: "keyAAAA" }, { direct: true, key: "keyBBBB" }]);
    const res = await coachFetch(url("m1"), {});
    expect(res.status).toBe(200);
    expect(calls).toEqual(["m1|keyAAAA", "m1|keyBBBB"]);
  });

  it("skips a model Google does not know", async () => {
    const { coachFetch } = setup({ m1: [reply(404)] }, [{ direct: true, key: "keyAAAA" }]);
    expect((await coachFetch(url("m1"), {})).status).toBe(200);
  });

  it("returns the last error intact when everything fails", async () => {
    const { coachFetch } = setup({ m1: [reply(503, "a"), reply(503, "a")], m2: [reply(503, "last"), reply(503, "last")] }, [{ direct: true, key: "keyAAAA" }]);
    const res = await coachFetch(url("m1"), {});
    expect(res.status).toBe(503);
    expect(await res.text()).toBe("last");
  });

  it("moves straight to the next model when the first one is too slow to start", async () => {
    const calls: string[] = [];
    const doFetch = async (target: string) => {
      const model = /models\/([^:]+):/.exec(target)![1]!;
      calls.push(model);
      if (model === "m1") throw new DOMException("Model connection timed out", "TimeoutError");
      return reply(200, "ok");
    };
    const coachFetch = createCoachFetch({ routes: [{ direct: true, key: "keyAAAA" }], models: ["m1", "m2"], gatewayUrl: GATEWAY, directUrl: DIRECT, signal: new AbortController().signal, doFetch, sleep: async () => {} });
    expect((await coachFetch(url("m1"), {})).status).toBe(200);
    expect(calls).toEqual(["m1", "m2"]);
  });
});
