import { useState } from "react";
import { Check, CircleAlert, Copy, LoaderCircle, Stethoscope } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { diagnoseCoach, type DiagLine } from "@/lib/coach-diagnose";
import { loadKeys } from "@/lib/coach-keys";

/** Runs a few quick checks and shows exactly where the coach stops answering. */
export function CoachDiagnose({ className }: { className?: string }) {
  const [lines, setLines] = useState<DiagLine[]>([]);
  const [running, setRunning] = useState(false);

  const run = async () => {
    setLines([]);
    setRunning(true);
    try { await diagnoseCoach(loadKeys(), (line) => setLines((prev) => [...prev, line])); } finally { setRunning(false); }
  };
  const report = lines.map((l) => `${l.ok === null ? "-" : l.ok ? "OK" : "FAIL"} ${l.label}: ${l.detail}`).join("\n");

  return (
    <Dialog onOpenChange={(open) => { if (open) void run(); }}>
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="outline" className={className}><Stethoscope /> تشخيص الكوتش</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>تشخيص الكوتش</DialogTitle>
          <DialogDescription>بيجرّب كل نموذج بمفتاحك من جهازك، وبعدها كوتش الموقع نفسه، ويقولك فين المشكلة بالظبط.</DialogDescription>
        </DialogHeader>
        <ul className="space-y-2 text-sm">
          {lines.map((l, i) => (
            <li key={i} className="flex gap-2 rounded-xl border border-border p-2.5">
              <span className="mt-0.5 shrink-0">{l.ok === null ? <CircleAlert className="size-4 text-accent" /> : l.ok ? <Check className="size-4 text-primary" /> : <CircleAlert className="size-4 text-destructive" />}</span>
              <span className="min-w-0"><span className="block font-bold" dir="ltr">{l.label}</span><span className="block break-words text-muted-foreground">{l.detail}</span></span>
            </li>
          ))}
          {running && <li className="flex items-center gap-2 text-muted-foreground"><LoaderCircle className="size-4 animate-spin" /> بفحص...</li>}
        </ul>
        {!running && lines.length > 0 && (
          <Button variant="secondary" onClick={() => { void navigator.clipboard?.writeText(report).then(() => toast.success("اتنسخ التقرير. ابعته لي.")); }}><Copy /> انسخ التقرير</Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
