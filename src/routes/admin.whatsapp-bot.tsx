import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bot, CheckCircle2, ExternalLink, MessageCircle, Users, Zap } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { Panel, Stat } from "@/components/dx";

export const Route = createFileRoute("/admin/whatsapp-bot")({
  ssr: false,
  head: () => ({ meta: [{ title: "WhatsApp Bot — DRAG X" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: WhatsAppBotAdmin,
});

const BOT_URL = (import.meta.env.VITE_WHATSAPP_BOT_URL || "").replace(/\/$/, "");

type BotStatus = { ok?: boolean; connection?: string; connectedNumber?: string | null };

function WhatsAppBotAdmin() {
  const [status, setStatus] = useState<BotStatus>({ connection: "checking" });

  useEffect(() => {
    async function load() {
      if (!BOT_URL) return setStatus({ connection: "not_configured" });
      try {
        const response = await fetch(`${BOT_URL}/health`);
        setStatus(await response.json());
      } catch {
        setStatus({ connection: "offline" });
      }
    }
    void load();
    const timer = window.setInterval(() => void load(), 5000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <AdminShell title="WHATSAPP BOT">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Bot status" value={status.connection === "connected" ? "ONLINE" : String(status.connection || "—").toUpperCase()} />
        <Stat label="Connected number" value={status.connectedNumber || "—"} />
        <Stat label="Bot users" value="—" hint="Wire to Supabase usage table" />
        <Stat label="Generations today" value="—" hint="Wire to sensitivity history" />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Panel>
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Bot className="h-5 w-5" /></div>
            <div>
              <p className="text-[10px] font-bold tracking-[.22em] text-primary">PERSISTENT SERVICE</p>
              <h2 className="mt-1 text-xl font-black tracking-wide">DRAG X BOT RUNTIME</h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">The WhatsApp process runs separately from the DRAG X website. This panel is the control surface; Render hosts the persistent bot runtime.</p>
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-border/60 bg-muted/20 p-4"><CheckCircle2 className="h-4 w-4 text-primary" /><p className="mt-3 text-[10px] font-bold tracking-widest">NO GROUP BROADCAST</p><p className="mt-1 text-xs text-muted-foreground">The bot ignores group chats.</p></div>
            <div className="rounded-xl border border-border/60 bg-muted/20 p-4"><Zap className="h-4 w-4 text-primary" /><p className="mt-3 text-[10px] font-bold tracking-widest">COMMAND DRIVEN</p><p className="mt-1 text-xs text-muted-foreground">Responses are triggered by supported commands.</p></div>
          </div>
        </Panel>

        <Panel>
          <div className="flex items-center gap-3"><MessageCircle className="h-5 w-5 text-primary" /><h2 className="display text-sm tracking-widest">BOT COMMANDS</h2></div>
          <div className="mt-5 space-y-2 font-mono text-xs text-muted-foreground">
            {["?help", "?sensitivity", "?plans", "?status", "?profile", "?history", "?support"].map(command => <div key={command} className="rounded-lg border border-border/50 bg-muted/10 px-3 py-2 text-primary">{command}</div>)}
          </div>
        </Panel>
      </div>

      <Panel className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div><h2 className="display text-sm tracking-widest">BOT ANALYTICS</h2><p className="mt-2 text-xs text-muted-foreground">Usage, premium verification, payment requests and sensitivity generations will be backed by Supabase.</p></div>
          <div className="flex gap-2 text-xs"><span className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2"><Users className="h-3.5 w-3.5" /> USERS —</span><span className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2"><Zap className="h-3.5 w-3.5" /> GENERATIONS —</span></div>
        </div>
      </Panel>

      {BOT_URL ? <a href={BOT_URL} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 text-xs font-bold tracking-widest text-primary hover:underline"><ExternalLink className="h-3.5 w-3.5" /> OPEN BOT SERVICE</a> : null}
    </AdminShell>
  );
}
