import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { newThreadId } from "@/lib/coach-history";

export const Route = createFileRoute("/coach/")({ component: CoachIndex });

/** Opening the coach starts a new chat; earlier chats stay in the history list. */
function CoachIndex() {
  const navigate = useNavigate();
  useEffect(() => {
    void navigate({ to: "/coach/$threadId", params: { threadId: newThreadId() }, replace: true });
  }, [navigate]);
  return null;
}
