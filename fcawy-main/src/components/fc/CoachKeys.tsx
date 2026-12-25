import { useState } from "react";
import { Check, CircleAlert, ExternalLink, Eye, EyeOff, KeyRound, LoaderCircle, Plus, Settings, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { checkKey, loadKeys, saveKeys, type KeyStatus } from "@/lib/coach-keys";
import { CoachDiagnose } from "./CoachDiagnose";

type Row = { value: string; status: KeyStatus | "checking" | "idle" };

export function CoachKeys() {
  const [rows, setRows] = useState<Row[]>([]);
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const open = () => { setRows(loadKeys().map((value) => ({ value, status: "idle" }))); setSaved(false); };
  const edit = (next: Row[]) => { setRows(next); setSaved(false); };

  const save = async () => {
    const values = [...new Set(rows.map((r) => r.value.trim()).filter(Boolean))];
    saveKeys(values);
    setRows(values.map((value) => ({ value, status: "checking" })));
    setSaving(true);
    const results = await Promise.all(values.map(checkKey));
    setRows(values.map((value, i) => ({ value, status: results[i] ?? "unknown" })));
    setSaving(false);
    setSaved(true);
    const good = results.filter((r) => r === "ok").length;
    const bad = results.filter((r) => r === "bad").length;
    if (!values.length) toast.success("اتمسحت المفاتيح من الجهاز ده.");
    else if (bad) toast.error(`اتحفظ ${values.length} مفتاح، بس ${bad} منهم مرفوض من جوجل. راجعه.`);
    else if (good === values.length) toast.success(`اتحفظ ${values.length === 1 ? "المفتاح" : `${values.length} مفاتيح`} وكله شغال ✓`);
    else toast.success(`اتحفظ ${values.length} مفتاح (ماقدرتش أفحصهم دلوقتي، جرّب الكوتش).`);
  };

  return (
    <Dialog onOpenChange={(o) => o && open()}>
      <DialogTrigger asChild><Button size="icon" variant="ghost" aria-label="مفاتيح Gemini"><Settings /></Button></DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><KeyRound className="size-5 text-primary" /> مفاتيح Gemini</DialogTitle>
          <DialogDescription>الكوتش بيستخدم أول مفتاح، ولما يخلص بيكمل بالتاني لوحده. المفاتيح محفوظة على الجهاز ده بس.</DialogDescription>
        </DialogHeader>

        <Button asChild variant="outline" className="w-full">
          <a href="https://aistudio.google.com/api-keys" target="_blank" rel="noopener noreferrer"><ExternalLink /> اجيب مفتاح مجاني من Google AI Studio</a>
        </Button>
        <ol className="list-decimal space-y-1 ps-5 text-xs leading-6 text-muted-foreground">
          <li>افتح الرابط فوق وسجّل بحساب جوجل.</li>
          <li>اضغط Create API key وانسخ المفتاح.</li>
          <li>ارجع هنا، الصقه واضغط "حفظ وفحص".</li>
          <li>لو عايز أكتر من مفتاح، اعمل كل مفتاح في مشروع مختلف عشان الحد اليومي يبقى منفصل.</li>
        </ol>

        <div className="space-y-2">
          {rows.length === 0 && <p className="rounded-xl border border-dashed border-border p-3 text-center text-sm text-muted-foreground">لسه مفيش مفاتيح. اضغط "مفتاح جديد".</p>}
          {rows.map((r, i) => (
            <div key={i} className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-5 shrink-0 text-sm text-muted-foreground">{i + 1}</span>
                <Input dir="ltr" type={show ? "text" : "password"} value={r.value} placeholder="API key" autoComplete="off" spellCheck={false}
                  onChange={(e) => edit(rows.map((x, j) => (j === i ? { value: e.target.value, status: "idle" } : x)))} />
                <span className="grid size-6 shrink-0 place-items-center" aria-live="polite">
                  {r.status === "checking" && <LoaderCircle className="size-4 animate-spin text-muted-foreground" />}
                  {r.status === "ok" && <Check className="size-5 text-primary" aria-label="شغال" />}
                  {r.status === "bad" && <CircleAlert className="size-5 text-destructive" aria-label="مرفوض" />}
                </span>
                <Button size="icon" variant="ghost" aria-label="حذف" onClick={() => edit(rows.filter((_, j) => j !== i))}><Trash2 /></Button>
              </div>
              {r.status === "bad" && <p className="ps-7 text-xs text-destructive">جوجل رفض المفتاح ده. اتأكد إنك نسخته كامل من غير مسافات.</p>}
              {r.status === "ok" && <p className="ps-7 text-xs text-primary">جوجل قبل المفتاح ده ✓</p>}
            </div>
          ))}
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => edit([...rows, { value: "", status: "idle" }])}><Plus /> مفتاح جديد</Button>
            <Button variant="ghost" size="icon" aria-label={show ? "إخفاء المفاتيح" : "إظهار المفاتيح"} onClick={() => setShow((v) => !v)}>{show ? <EyeOff /> : <Eye />}</Button>
          </div>
        </div>

        <Button className="w-full bg-gradient-primary font-bold text-primary-foreground shadow-glow hover:opacity-90" disabled={saving} onClick={() => void save()}>
          {saving ? <><LoaderCircle className="animate-spin" /> بفحص المفاتيح...</> : saved ? <><Check /> اتحفظ ✓</> : "حفظ وفحص"}
        </Button>
        <CoachDiagnose className="w-full" />
      </DialogContent>
    </Dialog>
  );
}
