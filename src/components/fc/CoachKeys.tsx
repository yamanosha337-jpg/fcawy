import { useState } from "react";
import { Plus, Settings, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { loadKeys, saveKeys } from "@/lib/coach-keys";

export function CoachKeys() {
  const [keys, setKeys] = useState<string[]>([]);
  const update = (next: string[]) => { setKeys(next); saveKeys(next); };
  return (
    <Dialog onOpenChange={(o) => o && setKeys(loadKeys())}>
      <DialogTrigger asChild><Button size="icon" variant="ghost" aria-label="مفاتيح Gemini"><Settings /></Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>مفاتيح Gemini</DialogTitle>
          <DialogDescription>الكوتش بيستخدم أول مفتاح، ولما يخلص بيكمل بالتاني لوحده. المفاتيح محفوظة على الجهاز ده بس.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {keys.map((k, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="w-5 shrink-0 text-sm text-muted-foreground">{i + 1}</span>
              <Input dir="ltr" type="password" value={k} placeholder="API key" onChange={(e) => update(keys.map((x, j) => (j === i ? e.target.value : x)))} />
              <Button size="icon" variant="ghost" aria-label="حذف" onClick={() => update(keys.filter((_, j) => j !== i))}><Trash2 /></Button>
            </div>
          ))}
          <Button variant="outline" className="w-full" onClick={() => update([...keys, ""])}><Plus /> مفتاح جديد</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
