import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { UIMessage } from "ai";
import { loadThreads, renameThread, saveThread, togglePin } from "./coach-history";

const msg = (text: string): UIMessage => ({ id: text, role: "user", parts: [{ type: "text", text }] });

describe("chat history", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-25T12:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("keeps a chosen name and the pin when the chat is saved again", () => {
    saveThread("a", [msg("first question")]);
    renameThread("a", "  Squad review  ");
    togglePin("a");
    saveThread("a", [msg("first question"), msg("second")]);
    const [thread] = loadThreads();
    expect(thread).toMatchObject({ id: "a", title: "Squad review", pinned: true, customTitle: true });
    expect(thread?.messages).toHaveLength(2);
  });

  it("lists pinned chats first and unpins on the second tap", () => {
    saveThread("old", [msg("old")]);
    vi.advanceTimersByTime(10);
    saveThread("new", [msg("new")]);
    expect(loadThreads().map((t) => t.id)).toEqual(["new", "old"]);
    togglePin("old");
    expect(loadThreads().map((t) => t.id)).toEqual(["old", "new"]);
    togglePin("old");
    expect(loadThreads().map((t) => t.id)).toEqual(["new", "old"]);
  });

  it("ignores an empty name", () => {
    saveThread("a", [msg("hello")]);
    const before = loadThreads()[0]?.title;
    renameThread("a", "   ");
    expect(loadThreads()[0]?.title).toBe(before);
  });
});
