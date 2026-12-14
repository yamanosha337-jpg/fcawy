import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { codesQuery } from "@/components/fc/AppShell";
import { CodeRow } from "@/components/fc/CodeRow";
import { Bell, BellRing } from "lucide-react";

export const Route = createFileRoute("/codes")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "FC Mobile 27 Redeem Codes | FC Hub 27" },
      { name: "description", content: "Latest active and expired FC Mobile redeem codes with one-tap copy and redeem." },
      { property: "og:title", content: "FC Mobile 27 Redeem Codes" },
      { property: "og:description", content: "Copy and redeem the newest FC Mobile codes in one tap." },
    ],
  }),
  component: CodesPage,
});

function CodesPage() {
  const { t } = useI18n();
  const { data, isLoading, isError } = useQuery(codesQuery);
  const [perm, setPerm] = useState<string>("default");
  useEffect(() => { if (typeof Notification !== "undefined") setPerm(Notification.permission); }, []);
  const active = data?.filter((c) => c.active) ?? [];
  const expired = data?.filter((c) => !c.active) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-5xl">{t("codes")}</h1>
        <Button variant="outline" className="ms-auto" disabled={perm === "granted"}
          onClick={async () => { if (typeof Notification !== "undefined") setPerm(await Notification.requestPermission()); }}>
          {perm === "granted" ? <><BellRing /> {t("alertsOn")}</> : <><Bell /> {t("enableAlerts")}</>}
        </Button>
      </div>
      {isError && <p className="text-destructive">{t("error")}</p>}
      <section className="space-y-3">
        <h2 className="text-3xl text-primary">{t("activeCodes")}</h2>
        {isLoading && <p className="text-muted-foreground">{t("loading")}</p>}
        {data && active.length === 0 && <p className="rounded-xl bg-muted p-4 text-muted-foreground">{t("noActive")}</p>}
        {active.map((c) => <CodeRow key={c.code} code={c} />)}
      </section>
      <section className="space-y-3">
        <h2 className="text-3xl text-muted-foreground">{t("expiredCodes")}</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {expired.map((c) => <CodeRow key={c.code} code={c} />)}
        </div>
      </section>
    </div>
  );
}
