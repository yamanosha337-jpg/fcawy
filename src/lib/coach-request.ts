// Bound each source independently while respecting cancellation of the whole chat.
export function coachSourceSignal(parent?: AbortSignal, ms = 6_000) {
  const deadline = AbortSignal.timeout(ms);
  return parent ? AbortSignal.any([parent, deadline]) : deadline;
}

// Stop waiting for a stalled connection, but do not cut off a healthy response stream.
export async function fetchCoachModel(url: string, init: RequestInit, ms = 20_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException("Model connection timed out", "TimeoutError")), ms);
  const signal = init.signal ? AbortSignal.any([init.signal, controller.signal]) : controller.signal;
  try {
    return await fetch(url, { ...init, signal });
  } finally {
    clearTimeout(timer);
  }
}