import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Bot, MessageSquarePlus, MessagesSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { loadThreads, newThreadId, setCoachDraft, type CoachThread } from "@/lib/coach-history";
import type { Player } from "@/lib/fc-types";
import { programLabel } from "@/lib/fc-types";

export function AskCoachButton({ player, draft, label }: { player: Player; draft?: string; label?: string }) {
  const navigate = useNavigate();
  const [threads, setThreads] = useState<CoachThread[]>([]);
  const go = (threadId: string) => {
    setCoachDraft(draft ?? `إيه رأيك في ${player.playerName} ${player.ovr} ${player.position} (${programLabel(player.program)})؟ `);
    void navigate({ to: "/coach/$threadId", params: { threadId } });
  };
  return (
    <DropdownMenu onOpenChange={(o) => o && setThreads(loadThreads())}>
      <DropdownMenuTrigger asChild><Button variant="outline"><Bot /> {label ?? "اسأل الكوتش"}</Button></DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem onSelect={() => go(newThreadId())}><MessageSquarePlus /> New chat</DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger disabled={!threads.length}><MessagesSquare /> Chat</DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="max-h-72 w-56 overflow-y-auto">
            <DropdownMenuLabel>الشاتات المحفوظة</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {threads.map((t) => <DropdownMenuItem key={t.id} onSelect={() => go(t.id)} className="truncate">{t.title}</DropdownMenuItem>)}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
