import { Link, useNavigate } from "@tanstack/react-router";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import {
  ArrowDown, ArrowUp, Bot, Calculator, Check, Coins, Copy, History, Home, ImagePlus, LoaderCircle, Pencil,
  MessageSquarePlus, Pin, PinOff, RotateCcw, Search, Sparkles, Square, Trash2, TriangleAlert, X,
} from "lucide-react";
import { buildMemory, peekCoachDraft, clearCoachDraft, deleteThread, getThread, loadThreads, newThreadId, renameThread, saveThread, togglePin, type CoachThread } from "@/lib/coach-history";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { usableKeys } from "@/lib/coach-keys";
import { loadStyle, saveStyle, type AnswerStyle } from "@/lib/coach-style";
import { CoachKeys } from "./CoachKeys";
import { CoachDiagnose } from "./CoachDiagnose";

type Img = { type: "file"; mediaType: string; filename: string; url: string };
/** Shrink to max 1280px JPEG data URL so uploads stay small and reliable. */
async function toImage(file: File): Promise<Img> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return { type: "file", mediaType: "image/jpeg", filename: file.name || "squad.jpg", url: c.toDataURL("image/jpeg", 0.85) };
}

const useL = () => {
  const { lang, t } = useI18n();
  return { lang, t, L: (ar: string, en: string) => (lang === "ar" ? ar : en) };
};
type Tr = (ar: string, en: string) => string;

/* ------------------------------------------------------------------ page + history ---- */

export function CoachPage({ threadId }: { threadId: string }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return <CoachLayout key={threadId} threadId={threadId} />;
}

function CoachLayout({ threadId }: { threadId: string }) {
  const navigate = useNavigate();
  const { L } = useL();
  const [threads, setThreads] = useState<CoachThread[]>(() => loadThreads());
  const [historyOpen, setHistoryOpen] = useState(false);
  const refresh = useCallback(() => setThreads(loadThreads()), []);
  const startNew = () => { setHistoryOpen(false); void navigate({ to: "/coach/$threadId", params: { threadId: newThreadId() } }); };
  const remove = (id: string) => {
    if (typeof window !== "undefined" && !window.confirm(L("تمسح المحادثة دي؟", "Delete this chat?"))) return;
    deleteThread(id);
    refresh();
    if (id === threadId) startNew();
  };
  const pin = (id: string) => { togglePin(id); refresh(); };
  const rename = (id: string, current: string) => {
    const next = typeof window !== "undefined" ? window.prompt(L("اسم المحادثة", "Chat name"), current) : null;
    if (next && next.trim()) { renameThread(id, next); refresh(); }
  };
  const list = <HistoryList threads={threads} activeId={threadId} onNew={startNew} onRemove={remove} onPick={() => setHistoryOpen(false)} onPin={pin} onRename={rename} />;
  return (
    <div className="fixed inset-0 z-50 flex bg-background md:static md:inset-auto md:z-auto md:mx-auto md:h-[calc(100dvh-8.5rem)] md:max-w-6xl md:gap-3 md:bg-transparent">
      <aside className="hidden w-64 shrink-0 flex-col overflow-hidden rounded-3xl border border-border/60 bg-card/50 backdrop-blur md:flex">{list}</aside>
      {historyOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button type="button" aria-label={L("إغلاق", "Close")} className="absolute inset-0 bg-black/60" onClick={() => setHistoryOpen(false)} />
          <div className="coach-in absolute inset-y-0 start-0 flex w-[85%] max-w-xs flex-col border-e border-border bg-background shadow-2xl">
            <div className="flex items-center justify-between px-3 pt-3">
              <span className="font-display text-2xl">{L("المحادثات", "Chats")}</span>
              <Button size="icon" variant="ghost" aria-label={L("إغلاق", "Close")} onClick={() => setHistoryOpen(false)}><X /></Button>
            </div>
            {list}
            <div className="grid grid-cols-2 gap-2 border-t border-border p-3">
              <Button asChild variant="secondary" size="sm"><Link to="/ovr-calculator" onClick={() => setHistoryOpen(false)}><Calculator /> OVR</Link></Button>
              <Button asChild variant="secondary" size="sm"><Link to="/budget-calculator" onClick={() => setHistoryOpen(false)}><Coins /> {L("الميزانية", "Budget")}</Link></Button>
            </div>
          </div>
        </div>
      )}
      <CoachChat threadId={threadId} onSaved={refresh} onOpenHistory={() => setHistoryOpen(true)} />
    </div>
  );
}

function dayGroup(ts: number, L: Tr) {
  const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
  const day = 86_400_000;
  if (ts >= startOfToday.getTime()) return L("النهارده", "Today");
  if (ts >= startOfToday.getTime() - day) return L("امبارح", "Yesterday");
  if (ts >= startOfToday.getTime() - 7 * day) return L("آخر 7 أيام", "Last 7 days");
  return L("أقدم", "Older");
}

function HistoryList({ threads, activeId, onNew, onRemove, onPick, onPin, onRename }: {
  threads: CoachThread[]; activeId: string; onNew: () => void; onRemove: (id: string) => void; onPick: () => void; onPin: (id: string) => void; onRename: (id: string, current: string) => void;
}) {
  const { L } = useL();
  const groups: { label: string; items: CoachThread[] }[] = [];
  for (const th of threads) {
    const label = th.pinned ? L("المثبّتة", "Pinned") : dayGroup(th.updatedAt, L);
    const g = groups.find((x) => x.label === label);
    if (g) g.items.push(th); else groups.push({ label, items: [th] });
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-3">
      <Button className="w-full bg-gradient-primary font-bold text-primary-foreground shadow-glow hover:opacity-90" onClick={onNew}>
        <MessageSquarePlus /> {L("شات جديد", "New chat")}
      </Button>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pe-1">
        {groups.length === 0 && <p className="px-2 py-6 text-center text-sm text-muted-foreground">{L("لسه مفيش محادثات.", "No chats yet.")}</p>}
        {groups.map((g) => (
          <div key={g.label}>
            <p className="px-2 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground">{g.label}</p>
            <div className="space-y-1">
              {g.items.map((th) => (
                <div key={th.id} className={`group flex items-center rounded-xl transition ${th.id === activeId ? "bg-primary/15 ring-1 ring-primary/40" : "hover:bg-secondary/70"}`}>
                  <Link to="/coach/$threadId" params={{ threadId: th.id }} onClick={onPick} className="min-w-0 flex-1 truncate px-3 py-2 text-sm">{th.title}</Link>
                  <button type="button" aria-label={L("تثبيت", "Pin")} onClick={() => onPin(th.id)}
                    className={cn("grid size-7 shrink-0 place-items-center rounded-lg transition hover:bg-secondary", th.pinned ? "text-primary" : "text-muted-foreground md:opacity-0 md:focus-visible:opacity-100 md:group-hover:opacity-100")}>
                    {th.pinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
                  </button>
                  <button type="button" aria-label={L("تغيير الاسم", "Rename")} onClick={() => onRename(th.id, th.title)}
                    className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-foreground md:opacity-0 md:focus-visible:opacity-100 md:group-hover:opacity-100">
                    <Pencil className="size-3.5" />
                  </button>
                  <button type="button" aria-label={L("حذف", "Delete")} onClick={() => onRemove(th.id)}
                    className="me-1 grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground transition hover:bg-destructive/20 hover:text-destructive md:opacity-0 md:focus-visible:opacity-100 md:group-hover:opacity-100">
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ chat ---- */

const MD: Components = {
  a: ({ href, children }) => <a href={href} target="_blank" rel="noreferrer noopener">{children}</a>,
  table: ({ children }) => <div className="overflow-x-auto rounded-lg border border-border"><table>{children}</table></div>,
};

type ToolPart = { type: string; state?: string; input?: Record<string, unknown> };
function toolLabel(part: ToolPart, L: Tr) {
  const name = part.type.replace(/^tool-/, "");
  const i = part.input ?? {};
  const s = (v: unknown) => (typeof v === "string" ? v : "");
  if (name === "searchPlayers") return L(`بدوّر على ${s(i["name"]) || "لاعب"}`, `Looking up ${s(i["name"]) || "a player"}`);
  if (name === "findPlayers") return L(`بقارن أحسن كروت ${s(i["position"])}`.trim(), `Comparing best ${s(i["position"])} cards`.trim());
  if (name === "searchGuides") return L(`بقرا الجايدات: ${s(i["query"])}`.trim(), `Reading guides: ${s(i["query"])}`.trim());
  if (name === "readTacticsGuide") return L("بقرا جايد التكتيكات", "Reading tactics guides");
  if (name === "compareCards") return L("بحسب الأوفر عند نفس الرانك", "Comparing OVR at the same rank");
  return L("بجمع المصادر", "Checking sources");
}

function ToolChips({ parts }: { parts: UIMessage["parts"] }) {
  const { L } = useL();
  const tools = parts.filter((p) => p.type.startsWith("tool-")) as unknown as ToolPart[];
  if (!tools.length) return null;
  return (
    <div className="mb-2 flex flex-wrap gap-1.5">
      {tools.map((p, i) => {
        const done = p.state === "output-available";
        const failed = p.state === "output-error";
        return (
          <span key={i} className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${failed ? "border-destructive/40 text-destructive" : done ? "border-primary/30 text-muted-foreground" : "border-accent/40 text-accent"}`}>
            {failed ? <TriangleAlert className="size-3" /> : done ? <Check className="size-3 text-primary" /> : <LoaderCircle className="size-3 animate-spin" />}
            <Search className="size-3 opacity-60" />
            <span className="truncate">{toolLabel(p, L)}</span>
          </span>
        );
      })}
    </div>
  );
}

function Avatar({ className = "size-8" }: { className?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-gradient-primary text-primary-foreground shadow-glow ${className}`}>
      <Bot className="size-1/2" />
    </span>
  );
}

function messageText(m: UIMessage) {
  return m.parts.map((p) => (p.type === "text" ? p.text : "")).join("\n").trim();
}

function CopyButton({ text }: { text: string }) {
  const { L } = useL();
  const [done, setDone] = useState(false);
  return (
    <button type="button" aria-label={L("نسخ", "Copy")} title={L("نسخ", "Copy")}
      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted-foreground transition hover:bg-secondary hover:text-foreground"
      onClick={() => {
        Promise.resolve(navigator.clipboard?.writeText(text))
          .then(() => { setDone(true); window.setTimeout(() => setDone(false), 1500); })
          .catch(() => {});
      }}>
      {done ? <Check className="size-3.5 text-primary" /> : <Copy className="size-3.5" />} {done ? L("اتنسخ", "Copied") : L("نسخ", "Copy")}
    </button>
  );
}

function IconCopy({ text }: { text: string }) {
  const { L } = useL();
  const [done, setDone] = useState(false);
  return (
    <button type="button" aria-label={L("نسخ", "Copy")} title={L("نسخ", "Copy")}
      className="grid size-7 place-items-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-foreground"
      onClick={() => {
        Promise.resolve(navigator.clipboard?.writeText(text))
          .then(() => { setDone(true); window.setTimeout(() => setDone(false), 1500); })
          .catch(() => {});
      }}>
      {done ? <Check className="size-3.5 text-primary" /> : <Copy className="size-3.5" />}
    </button>
  );
}

function MessageRow({ m, last, busy, onRetry, onZoom, onEdit, onMore }: { m: UIMessage; last: boolean; busy: boolean; onRetry: () => void; onZoom: (url: string) => void; onEdit: (id: string, text: string) => void; onMore: () => void }) {
  const { L } = useL();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const images = m.parts.filter((p): p is Extract<typeof p, { type: "file" }> => p.type === "file" && p.mediaType.startsWith("image/"));
  const text = messageText(m);
  if (m.role === "user" && editing) {
    return (
      <div className="coach-in flex justify-end">
        <div className="w-full max-w-[92%] space-y-2 md:max-w-[75%]">
          <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus rows={3} dir="auto" className="min-h-24 rounded-2xl bg-background text-base" />
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>{L("إلغاء", "Cancel")}</Button>
            <Button type="button" size="sm" disabled={!draft.trim() || busy} onClick={() => { setEditing(false); onEdit(m.id, draft.trim()); }}>{L("حفظ وإرسال", "Save & send")}</Button>
          </div>
        </div>
      </div>
    );
  }
  if (m.role === "user") {
    return (
      <div className="coach-in flex justify-end">
        <div className="max-w-[88%] space-y-2 md:max-w-[75%]">
          {images.length > 0 && (
            <div className="flex flex-wrap justify-end gap-2">
              {images.map((img, i) => (
                <button key={i} type="button" onClick={() => onZoom(img.url)} aria-label={L("تكبير الصورة", "Enlarge image")} className="overflow-hidden rounded-2xl border border-border/60 transition hover:opacity-90">
                  <img src={img.url} alt="squad" className="max-h-48 max-w-full object-cover" />
                </button>
              ))}
            </div>
          )}
          {text && <div className="whitespace-pre-wrap break-words rounded-3xl rounded-ee-md bg-gradient-primary px-4 py-2.5 text-[0.95rem] font-medium leading-relaxed text-primary-foreground shadow-lg">{text}</div>}
          {text && (
            <div className="flex justify-end gap-0.5">
              <IconCopy text={text} />
              <button type="button" disabled={busy} aria-label={L("تعديل", "Edit")} title={L("تعديل", "Edit")}
                className="grid size-7 place-items-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-foreground disabled:opacity-40"
                onClick={() => { setDraft(text); setEditing(true); }}>
                <Pencil className="size-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="coach-in flex gap-3">
      <Avatar />
      <div className="min-w-0 flex-1">
        <ToolChips parts={m.parts} />
        {text && <div className="coach-prose"><ReactMarkdown components={MD}>{text}</ReactMarkdown></div>}
        {text && !(busy && last) && (
          <div className="mt-2 flex items-center gap-1">
            <CopyButton text={text} />
            {last && (
              <button type="button" onClick={onRetry} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted-foreground transition hover:bg-secondary hover:text-foreground">
                <RotateCcw className="size-3.5" /> {L("إعادة الرد", "Retry reply")}
              </button>
            )}
            {last && (
              <button type="button" onClick={onMore} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted-foreground transition hover:bg-secondary hover:text-foreground">
                {L("فصّل أكتر", "More detail")}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function CoachChat({ threadId, onSaved, onOpenHistory }: { threadId: string; onSaved: () => void; onOpenHistory: () => void }) {
  const { t, lang, L } = useL();
  const [input, setInput] = useState(() => peekCoachDraft());
  useEffect(() => clearCoachDraft(), []);
  const [files, setFiles] = useState<Img[]>([]);
  const [zoom, setZoom] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const addFiles = async (list: File[]) => {
    const imgs = list.filter((f) => f.type.startsWith("image/"));
    if (!imgs.length) return;
    const added = await Promise.all(imgs.map(toImage));
    setFiles((prev) => [...prev, ...added].slice(0, 8));
  };
  const fileRef = useRef<HTMLInputElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const [style, setStyle] = useState<AnswerStyle>("short");
  const styleRef = useRef<AnswerStyle>("short");
  useEffect(() => { const saved = loadStyle(); styleRef.current = saved; setStyle(saved); }, []);
  const changeStyle = (next: AnswerStyle) => { styleRef.current = next; setStyle(next); saveStyle(next); };
  const { messages, sendMessage, regenerate, clearError, status, stop, error, setMessages } = useChat({
    id: threadId,
    messages: getThread(threadId)?.messages ?? [],
    transport: new DefaultChatTransport({ api: "/api/coach", body: () => ({ memory: buildMemory(threadId), keys: usableKeys(), style: styleRef.current }) }),
  });
  useEffect(() => {
    if (status === "submitted" || status === "streaming" || messages.length === 0) return;
    saveThread(threadId, messages);
    onSaved();
  }, [messages, status, threadId, onSaved]);
  useEffect(() => {
    if (status === "submitted" && messages.length) saveThread(threadId, messages);
  }, [status, messages, threadId]);
  const busy = status === "submitted" || status === "streaming";
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!busy) { setElapsed(0); return; }
    const startedAt = Date.now();
    setElapsed(0);
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [busy]);
  const lastMessage = messages.at(-1);

  // Phones suspend a page that is in the background and its open request dies silently.
  // Keep fresh references so the listeners below never call a stale stop/regenerate.
  const actions = useRef({ stop, regenerate, clearError });
  actions.current = { stop, regenerate, clearError };
  const busyRef = useRef(busy);
  busyRef.current = busy;
  const [stalled, setStalled] = useState(false);
  const [emptyReply, setEmptyReply] = useState(false);
  const wasBusy = useRef(false);
  const stalledRef = useRef(false);
  stalledRef.current = stalled;
  const restart = useCallback(async () => {
    stick.current = true;
    setStalled(false);
    setEmptyReply(false);
    await actions.current.stop();
    actions.current.clearError();
    void actions.current.regenerate();
  }, []);
  const hiddenAt = useRef<number | null>(null);
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") { hiddenAt.current = Date.now(); return; }
      const away = hiddenAt.current ? Date.now() - hiddenAt.current : 0;
      hiddenAt.current = null;
      if ((busyRef.current || stalledRef.current) && away > 2000) void restart();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [restart]);
  // A request that finished without any answer and without an error would otherwise end in silence.
  useEffect(() => {
    if (wasBusy.current && !busy && !error && !stalledRef.current) {
      const last = messages.at(-1);
      const answered = last?.role === "assistant" && (messageText(last).length > 0 || last.parts.some((p) => p.type.startsWith("tool-")));
      if (!answered) setEmptyReply(true);
    }
    wasBusy.current = busy;
  }, [busy, error, messages]);
  // A reply that never starts or never ends: stop waiting and offer a retry.
  useEffect(() => {
    if (busy && elapsed >= 120) { void actions.current.stop(); setStalled(true); }
  }, [busy, elapsed]);
  // The app was closed while a question was unanswered: ask it again when the chat reopens.
  const resumed = useRef(false);
  useEffect(() => {
    if (resumed.current) return;
    resumed.current = true;
    const saved = getThread(threadId);
    if (messages.at(-1)?.role === "user" && status === "ready" && !error && saved && Date.now() - saved.updatedAt < 15 * 60_000) void restart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const thinking = busy && (status === "submitted" || lastMessage?.role !== "assistant"
    || !lastMessage.parts.some((part) => part.type === "text" && part.text.trim()));

  // Keep the newest message in view, unless the reader scrolled up on purpose.
  const scrollRef = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const [atBottom, setAtBottom] = useState(true);
  const scrollToBottom = useCallback((smooth: boolean) => {
    const el = scrollRef.current;
    if (!el) return;
    if (typeof el.scrollTo === "function") el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
    else el.scrollTop = el.scrollHeight;
  }, []);
  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
    stick.current = near;
    setAtBottom(near);
  };
  useEffect(() => { if (stick.current) scrollToBottom(false); }, [messages, status, error, scrollToBottom]);

  useEffect(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [input]);

  const send = (text: string, withFiles: Img[] = []) => {
    stick.current = true;
    setStalled(false);
    setEmptyReply(false);
    sendMessage(withFiles.length ? { text, files: withFiles } : { text });
  };
  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (busy || (!input.trim() && !files.length)) return;
    send(input.trim() || "حلل تشكيلتي وقولي أغير إيه", files);
    setInput("");
    setFiles([]);
    if (fileRef.current) fileRef.current.value = "";
  };
  const retry = () => { setStalled(false); setEmptyReply(false); clearError(); stick.current = true; void regenerate(); };
  // Editing a message drops everything after it and asks again with the new text (pictures stay attached).
  const editMessage = (id: string, newText: string) => {
    const index = messages.findIndex((x) => x.id === id);
    const original = messages[index];
    if (index < 0 || !original) return;
    const files = original.parts
      .filter((p): p is Extract<typeof p, { type: "file" }> => p.type === "file")
      .map((p): Img => ({ type: "file", mediaType: p.mediaType, filename: p.filename ?? "squad.jpg", url: p.url }));
    setStalled(false);
    clearError();
    setMessages(messages.slice(0, index));
    send(newText, files);
  };
  const askMore = () => send(L("فصّل أكتر في إجابتك الأخيرة", "Give more detail on your last answer"));

  const suggestions = [
    { icon: ImagePlus, title: L("حلل تشكيلتي", "Analyze my squad"), hint: L("ارفع صورة التشكيلة", "Upload a screenshot"), run: () => fileRef.current?.click() },
    { icon: Sparkles, title: L("أحسن CM بـ 15000 شارد", "Best CM for 15,000 shards"), hint: L("بيبحث في قاعدة اللاعبين", "Searches the player database"), run: () => send("رشحلي أحسن CM بميزانية 15000 شارد") },
    { icon: Calculator, title: L("إزاي بتتحسب OVR التشكيلة؟", "How is squad OVR calculated?"), hint: L("شرح بسيط بمثال", "A simple walkthrough"), run: () => send("اشرحلي إزاي بتتحسب OVR التشكيلة بمثال") },
    { icon: Coins, title: L("آخر التسريبات والإيفنتات", "Latest leaks & events"), hint: L("من الجايدات والمصادر", "From guides and sources"), run: () => send("إيه آخر التسريبات والإيفنتات الجاية؟") },
  ];

  return (
    <section
      className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-background md:rounded-3xl md:border md:border-border/60 md:bg-card/50 md:shadow-2xl md:backdrop-blur"
      onDragEnter={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); dragDepth.current++; setDragging(true); } }}
      onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) e.preventDefault(); }}
      onDragLeave={() => { dragDepth.current = Math.max(0, dragDepth.current - 1); if (dragDepth.current === 0) setDragging(false); }}
      onDrop={(e) => { e.preventDefault(); dragDepth.current = 0; setDragging(false); void addFiles(Array.from(e.dataTransfer.files)); }}
    >
      <header className="flex items-center gap-2 border-b border-border/60 px-3 py-2.5 md:px-4">
        <Button asChild size="icon" variant="ghost" className="md:hidden"><Link to="/" aria-label={L("الرئيسية", "Home")}><Home /></Link></Button>
        <span className="relative">
          <Avatar className="size-9 md:size-10" />
          <span className={`absolute -bottom-0.5 -end-0.5 size-3 rounded-full border-2 border-card ${busy ? "animate-pulse bg-accent" : "bg-success"}`} />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-2xl leading-none md:text-3xl">{t("coach")}</h1>
          <p className="truncate text-xs text-muted-foreground">{busy ? L("بيكتب...", "Typing...") : L("مدرب FC Mobile 27 الذكي", "Your FC Mobile 27 AI coach")}</p>
        </div>
        <Button size="icon" variant="ghost" className="md:hidden" aria-label={L("المحادثات", "Chats")} onClick={onOpenHistory}><History /></Button>
        <CoachKeys />
        <Button asChild variant="ghost" size="icon" title="Budget" className="hidden md:inline-flex"><Link to="/budget-calculator" aria-label="Budget"><Coins /></Link></Button>
        <Button asChild variant="ghost" size="icon" title={t("ovrCalc")} className="hidden md:inline-flex"><Link to="/ovr-calculator" aria-label={t("ovrCalc")}><Calculator /></Link></Button>
      </header>

      <div ref={scrollRef} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto px-3 py-5 md:px-6">
        <div className="mx-auto flex min-h-full max-w-3xl flex-col gap-6">
          {messages.length === 0 && !thinking ? (
            <div className="coach-in my-auto flex flex-col items-center py-6 text-center">
              <Avatar className="size-16" />
              <h2 className="mt-4 text-4xl">{L("إزاي أقدر أساعدك؟", "How can I help?")}</h2>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">{t("coachIntro")}</p>
              <div className="mt-6 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
                {suggestions.map((s) => (
                  <button key={s.title} type="button" onClick={s.run}
                    className="group flex items-start gap-3 rounded-2xl border border-border/70 bg-background/40 p-3 text-start transition hover:border-primary/50 hover:bg-secondary/60">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground"><s.icon className="size-4" /></span>
                    <span className="min-w-0"><span className="block text-sm font-semibold">{s.title}</span><span className="block text-xs text-muted-foreground">{s.hint}</span></span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m, i) => <MessageRow key={m.id} m={m} last={i === messages.length - 1} busy={busy} onRetry={retry} onZoom={setZoom} onEdit={editMessage} onMore={askMore} />)
          )}
          {thinking && (
            <div role="status" aria-live="polite" className="coach-in flex items-center gap-3">
              <Avatar />
              <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-background/40 px-3 py-2">
                <div className="text-sm">
                  <p className="flex items-center gap-2">{t("coachThinking")} <span className="inline-flex gap-0.5"><i className="coach-dot" /><i className="coach-dot [animation-delay:.2s]" /><i className="coach-dot [animation-delay:.4s]" /></span></p>
                  {elapsed >= 10 && <p className="mt-0.5 text-xs text-muted-foreground">{t("coachSlow")} {lang === "ar" ? `(${elapsed} ثانية)` : `(${elapsed}s)`}</p>}
                </div>
              </div>
            </div>
          )}
          {stalled && !busy && !error && (
            <div role="alert" className="coach-in flex items-start gap-3 rounded-2xl border border-accent/40 bg-accent/10 p-3 text-sm">
              <TriangleAlert className="mt-0.5 size-5 shrink-0 text-accent" />
              <div className="min-w-0 flex-1 space-y-2">
                <p>{L("الرد اتأخر أكتر من اللازم فوقفته. اضغط وجرّب تاني.", "The reply took too long and was stopped. Tap to try again.")}</p>
                <div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant="outline" onClick={retry}><RotateCcw /> {L("إعادة الرد", "Retry reply")}</Button><CoachDiagnose /></div>
              </div>
            </div>
          )}
          {emptyReply && !busy && !error && !stalled && (
            <div role="alert" className="coach-in flex items-start gap-3 rounded-2xl border border-accent/40 bg-accent/10 p-3 text-sm">
              <TriangleAlert className="mt-0.5 size-5 shrink-0 text-accent" />
              <div className="min-w-0 flex-1 space-y-2">
                <p>{L("الكوتش قفل الاتصال من غير ما يرد. ممكن النموذج أو المفتاح فيه مشكلة. جرّب تاني أو شغّل التشخيص يقولك فين المشكلة.", "The coach closed the connection without answering. The model or key may have a problem. Retry, or run the diagnosis to see where it fails.")}</p>
                <div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant="outline" onClick={retry}><RotateCcw /> {L("إعادة الرد", "Retry reply")}</Button><CoachDiagnose /></div>
              </div>
            </div>
          )}
          {error && (
            <div role="alert" className="coach-in flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-3 text-sm">
              <TriangleAlert className="mt-0.5 size-5 shrink-0 text-destructive" />
              <div className="min-w-0 flex-1 space-y-2">
                <p className="break-words">{error.message}</p>
                <div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant="outline" onClick={retry}><RotateCcw /> {lang === "ar" ? "إعادة الرد" : "Retry reply"}</Button><CoachDiagnose /></div>
              </div>
            </div>
          )}
          {!busy && !error && !emptyReply && lastMessage?.role === "user" && (
            <Button type="button" size="sm" variant="outline" className="self-start" onClick={retry}><RotateCcw /> {lang === "ar" ? "إعادة الرد" : "Retry reply"}</Button>
          )}
        </div>
      </div>

      {!atBottom && messages.length > 0 && (
        <button type="button" aria-label={L("لآخر الرسائل", "Jump to latest")} onClick={() => { stick.current = true; scrollToBottom(true); }}
          className="coach-in absolute inset-x-0 bottom-28 mx-auto grid size-9 place-items-center rounded-full border border-border bg-background/90 text-foreground shadow-lg backdrop-blur transition hover:bg-secondary">
          <ArrowDown className="size-4" />
        </button>
      )}

      <form onSubmit={submit} className="border-t border-border/60 p-3 md:p-4">
        <div className="mx-auto max-w-3xl rounded-3xl border border-border bg-background/70 p-2 shadow-lg transition focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/20">
          {files.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto px-1 pb-2 pt-1">
              {files.map((f, i) => (
                <div key={i} className="relative shrink-0">
                  <img src={f.url} alt="" className="size-14 rounded-xl border border-border object-cover" />
                  <button type="button" aria-label="شيل الصورة" className="absolute -end-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-destructive text-destructive-foreground shadow" onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}><X className="size-3" /></button>
                </div>
              ))}
            </div>
          )}
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { void addFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
          <Textarea ref={taRef} value={input} onChange={(e) => setInput(e.target.value)}
            onPaste={(e) => { const f = Array.from(e.clipboardData.files); if (f.some((x) => x.type.startsWith("image/"))) { e.preventDefault(); void addFiles(f); } }}
            placeholder={t("askCoach")} rows={1}
            className="max-h-[168px] min-h-11 resize-none border-0 bg-transparent px-3 py-2.5 text-base shadow-none focus-visible:ring-0"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }} />
          <div className="flex items-center gap-1 px-1 pb-0.5">
            <Button type="button" size="icon" variant="ghost" className="rounded-full" aria-label={t("attachSquad")} title={t("attachSquad")} onClick={() => fileRef.current?.click()}><ImagePlus /></Button>
            <div dir="ltr" className="flex items-center gap-1.5 text-[11px] font-bold" title={L("حجم الرد", "Answer length")}>
              <span className={cn("transition", style === "short" ? "text-primary" : "text-muted-foreground")}>{L("مختصر", "Short")}</span>
              <button type="button" role="switch" aria-checked={style === "detailed"} aria-label={L("رد مفصّل", "Detailed answers")} onClick={() => changeStyle(style === "short" ? "detailed" : "short")}
                className={cn("relative h-6 w-11 shrink-0 rounded-full border transition-colors", style === "detailed" ? "border-primary bg-primary" : "border-border bg-muted")}>
                <span className={cn("absolute top-0.5 size-5 rounded-full bg-background shadow transition-all", style === "detailed" ? "left-[1.375rem]" : "left-0.5")} />
              </button>
              <span className={cn("transition", style === "detailed" ? "text-primary" : "text-muted-foreground")}>{L("مفصّل", "Detailed")}</span>
            </div>
            <span className="hidden flex-1 px-2 text-xs text-muted-foreground sm:block">{L("Enter للإرسال · Shift+Enter سطر جديد", "Enter to send · Shift+Enter for a new line")}</span>
            <span className="flex-1 sm:hidden" />
            {busy ? (
              <Button type="button" size="icon" variant="destructive" className="rounded-full" aria-label={t("stop")} onClick={() => stop()}><Square /></Button>
            ) : (
              <Button type="submit" size="icon" className="rounded-full bg-gradient-primary shadow-glow hover:opacity-90" aria-label={t("send")} disabled={!input.trim() && !files.length}><ArrowUp /></Button>
            )}
          </div>
        </div>
      </form>

      {dragging && (
        <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center border-2 border-dashed border-primary bg-background/80 backdrop-blur-sm">
          <div className="text-center"><ImagePlus className="mx-auto size-10 text-primary" /><p className="mt-2 font-semibold">{L("سيب الصورة هنا", "Drop your screenshot here")}</p></div>
        </div>
      )}
      {zoom && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/85 p-4" role="dialog" aria-modal="true" onClick={() => setZoom(null)}>
          <button type="button" aria-label={L("إغلاق", "Close")} className="absolute end-4 top-4 grid size-10 place-items-center rounded-full bg-background/80" onClick={() => setZoom(null)}><X /></button>
          <img src={zoom} alt="" className="max-h-full max-w-full rounded-xl object-contain" />
        </div>
      )}
    </section>
  );
}
