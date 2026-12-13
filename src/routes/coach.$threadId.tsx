import { createFileRoute } from "@tanstack/react-router";
import { CoachPage } from "@/components/fc/CoachChat";

export const Route = createFileRoute("/coach/$threadId")({ component: CoachThreadPage });

function CoachThreadPage() {
  const { threadId } = Route.useParams();
  return <CoachPage threadId={threadId} />;
}
