// Resilient Gemini fetch for the coach: retries "high demand" errors, falls back to other models,
// and rotates API keys when one is exhausted or rejected. Kept free of imports so it is easy to test.

export type CoachRoute = { direct: boolean; key: string };

export type CoachFetchOptions = {
  routes: CoachRoute[];
  /** Tried in order; the first healthy model wins. */
  models: string[];
  gatewayUrl: string;
  directUrl: string;
  /** Bearer token for the Lovable gateway route (only used when a route has direct: false). */
  gatewayToken?: string | undefined;
  signal: AbortSignal;
  doFetch: (url: string, init: RequestInit) => Promise<Response>;
  sleep?: (ms: number) => Promise<void>;
  log?: (...args: unknown[]) => void;
};

// Cooldowns survive across the several model calls of one chat turn (and across turns on a warm server).
const cooldowns = new Map<string, number>();
const cool = (id: string, ms: number) => cooldowns.set(id, Date.now() + ms);
const isCool = (id: string) => (cooldowns.get(id) ?? 0) > Date.now();
export const resetCoachCooldowns = () => cooldowns.clear();

const fingerprint = (key: string) => `…${key.slice(-4)}`;
const MODEL_RE = /\/models\/([^/:?]+)(:[^?]*)?/;
const OVERLOADED = [500, 502, 503, 504, 529];
const MAX_ATTEMPTS = 8;

export function createCoachFetch(opts: CoachFetchOptions) {
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const log = opts.log ?? (() => {});

  return async function coachFetch(url: string | URL | Request, init?: RequestInit): Promise<Response> {
    const original = String(url);
    const hasModel = MODEL_RE.test(original);
    const allModels = hasModel ? opts.models : [""];
    const models = allModels.filter((m) => !isCool(`model:${m}`));
    const modelList = models.length ? models : allModels;
    const routes = opts.routes.filter((r) => !isCool(`key:${r.key}`));
    const routeList = routes.length ? routes : opts.routes;

    let last: Response | undefined;
    let lastError: unknown;
    let attempts = 0;

    for (const model of modelList) {
      const modelUrl = hasModel ? original.replace(MODEL_RE, (_m, _name, rest) => `/models/${model}${rest ?? ""}`) : original;
      let tryNextModel = false;

      for (const route of routeList) {
        if (tryNextModel) break;
        const pair = `${route.key}|${model}`;
        if (isCool(pair) && routeList.length > 1) continue;

        const combinedSignal = init?.signal ? AbortSignal.any([opts.signal, init.signal]) : opts.signal;
        for (let retry = 0; retry < 2; retry++) {
          if (combinedSignal.aborted) throw combinedSignal.reason ?? new DOMException("Aborted", "AbortError");
          if (++attempts > MAX_ATTEMPTS) return last ?? Promise.reject(lastError ?? new Error("Too many model attempts"));

          const headers = new Headers(init?.headers);
          headers.delete("x-goog-api-key");
          let target = modelUrl;
          if (route.direct) {
            target = target.replace(opts.gatewayUrl, opts.directUrl);
            headers.set("x-goog-api-key", route.key);
          } else {
            headers.set("Authorization", `Bearer ${opts.gatewayToken ?? ""}`);
            headers.set("X-Connection-Api-Key", route.key);
          }

          let res: Response;
          try {
            log("Coach model request", model || "(default)", route.direct ? `key ${fingerprint(route.key)}` : "project connection", `try ${retry + 1}`);
            res = await opts.doFetch(target, { ...init, headers, signal: combinedSignal });
          } catch (error) {
            lastError = error;
            log("Coach model connection failed", error instanceof Error ? error.name : "unknown");
            if (opts.signal.aborted || init?.signal?.aborted) throw error;
            // A model that took too long to start answering is not retried; the next model gets the time instead.
            if ((error as { name?: string } | null)?.name === "TimeoutError") { cool(`model:${model}`, 60_000); tryNextModel = true; break; }
            if (retry < 1) { await sleep(700); continue; }
            cool(`model:${model}`, 20_000);
            tryNextModel = true;
            break;
          }
          if (res.status < 400) return res;

          // Read the error once and keep a replayable copy, so the last failure can still be returned intact.
          const text = await res.text().catch(() => "");
          last = new Response(text, { status: res.status, statusText: res.statusText, headers: { "content-type": res.headers.get("content-type") ?? "application/json" } });
          log("Coach model response", res.status);

          // Gemini is busy ("high demand"): wait a little and retry, then move to the next model.
          if (OVERLOADED.includes(res.status)) {
            if (retry < 1) { await sleep(700 * 2 ** retry + Math.random() * 300); continue; }
            cool(`model:${model}`, 30_000);
            tryNextModel = true;
            break;
          }
          // Model name unknown to Google: skip it.
          if (res.status === 404) {
            cool(`model:${model}`, 10 * 60_000);
            tryNextModel = true;
            break;
          }
          if (res.status === 429) {
            cool(pair, /PerDay|per day/i.test(text) ? 30 * 60_000 : 60_000);
            break; // next key, same model
          }
          if (res.status === 401 || res.status === 403 || (res.status === 400 && /API_KEY|API key/i.test(text))) {
            cool(`key:${route.key}`, 10 * 60_000);
            break; // bad key: next key
          }
          if (res.status === 400) {
            // Request not supported by this model (e.g. a thinking option): try the next model.
            tryNextModel = true;
            break;
          }
          return last; // any other client error: nothing to gain from retrying
        }
      }
    }
    if (last) return last;
    if (lastError) throw lastError;
    return new Response("No key", { status: 401 });
  };
}
