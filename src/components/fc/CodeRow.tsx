import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type { RedeemCode } from "@/lib/fc-types";
import { useI18n } from "@/lib/i18n";
import { copyAndRedeem } from "@/lib/code-alerts";
import { Copy, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";

export function CodeRow({ code }: { code: RedeemCode }) {
  const { t } = useI18n();
  return (
    <div className={cn("flex items-center gap-3 rounded-xl border bg-card p-3", code.active ? "border-primary shadow-glow" : "border-border")}>
      <div className="min-w-0 flex-1">
        <div className={cn("font-mono text-lg font-bold tracking-wider", !code.active && "text-muted-foreground")}>{code.code}</div>
        <div className="truncate text-sm">{code.reward}</div>
        <div className="text-xs text-muted-foreground">{code.date}</div>
      </div>
      <Button size="icon" variant="ghost" aria-label="copy" onClick={async () => { await navigator.clipboard.writeText(code.code).catch(() => {}); toast.success(t("copied")); }}>
        <Copy />
      </Button>
      <Button variant={code.active ? "default" : "secondary"} onClick={async () => { await copyAndRedeem(code.code); toast.success(t("copied")); }}>
        <ExternalLink /> {t("redeem")}
      </Button>
    </div>
  );
}
