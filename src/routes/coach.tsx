import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/coach")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "AI Coach for FC Mobile 27 | FC Hub 27" },
      { name: "description", content: "Upload your FC Mobile squad and get AI advice on upgrades, OVR and division-ready players." },
      { property: "og:title", content: "AI Coach for FC Mobile 27" },
      { property: "og:description", content: "Squad advice, OVR and upgrades from an AI coach." },
    ],
  }),
  component: () => <Outlet />,
});
