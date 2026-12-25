import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { CoachPage } from "@/components/fc/CoachChat";

const chat = vi.hoisted(() => ({
  messages: [{ id: "question", role: "user", parts: [{ type: "text", text: "CM for 15000 shards" }] }],
  sendMessage: vi.fn(), regenerate: vi.fn().mockResolvedValue(undefined), clearError: vi.fn(),
  stop: vi.fn(), status: "error", error: new Error("Failed to send"),
}));
const threads = vi.hoisted(() => []);
vi.mock("@ai-sdk/react", () => ({ useChat: () => chat }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <span>{children}</span>, useNavigate: () => vi.fn(),
}));
vi.mock("@/lib/i18n", () => ({ useI18n: () => ({ lang: "ar", t: (key: string) => key }) }));
vi.mock("@/components/fc/CoachKeys", () => ({ CoachKeys: () => null }));
vi.mock("@/lib/coach-history", () => ({
  buildMemory: () => "", peekCoachDraft: () => "", clearCoachDraft: vi.fn(), deleteThread: vi.fn(),
  getThread: () => ({ messages: chat.messages }), loadThreads: () => threads,
  newThreadId: () => "new", saveThread: vi.fn(),
}));

describe("coach retry", () => {
  it("clears a failed send and regenerates instead of appending another user question", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    await act(async () => root.render(<CoachPage threadId="test" />));
    const retry = Array.from(container.querySelectorAll("button")).find(button => button.textContent?.includes("إعادة الرد"));
    expect(retry).toBeDefined();
    await act(async () => retry?.click());
    expect(chat.clearError).toHaveBeenCalledOnce();
    expect(chat.regenerate).toHaveBeenCalledOnce();
    expect(chat.sendMessage).not.toHaveBeenCalled();
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });
});