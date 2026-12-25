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
    <div className={cn("flex min-w-0 items-center gap-2 rounded-xl border bg-card px-3 py-2", code.active ? "border-primary shadow-glow" : "border-border")}>
      <div className="min-w-0 flex-1">
        <div className={cn("break-all font-mono text-[15px] font-bold tracking-wide sm:text-lg sm:tracking-wider", !code.active && "text-muted-foreground")}>{code.code}</div>
        <div className="truncate text-xs sm:text-sm">{code.reward}</div>
        <div className="text-[11px] text-muted-foreground sm:text-xs">{code.date}</div>
      </div>
      <Button size="icon" variant="ghost" className="size-8 shrink-0" aria-label="copy" onClick={async () => { await navigator.clipboard.writeText(code.code).catch(() => {}); toast.success(t("copied")); }}>
        <Copy />
      </Button>
      <Button size="sm" className="shrink-0" variant={code.active ? "default" : "secondary"} onClick={async () => { await copyAndRedeem(code.code); toast.success(t("copied")); }}>
        <ExternalLink /> {t("redeem")}
      </Button>
    </div>
  );
}
