import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { loadThreads, newThreadId } from "@/lib/coach-history";

export const Route = createFileRoute("/coach/")({ component: CoachIndex });

function CoachIndex() {
  const navigate = useNavigate();
  useEffect(() => {
    const id = loadThreads()[0]?.id ?? newThreadId();
    void navigate({ to: "/coach/$threadId", params: { threadId: id }, replace: true });
  }, [navigate]);
  return null;
}
