import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Archive, ArrowUpRight, Clock3, Megaphone, Radio, Send, Sparkles, Users } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/app-header";
import { Panel } from "@/components/dx";
import { supabase } from "@/integrations/supabase/client";
import { listCommunityMessages, postCommunityMessage, getCommunityConfig } from "@/lib/community.functions";

export const Route = createFileRoute("/chat")({
  ssr: false,
  head: () => ({ meta: [{ title: "DRAG X — Community Bulletin" }] }),
  component: CommunityChat,
});

type BulletinTab = "recent" | "archive";

function formatPostTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "JUST NOW";
  const elapsed = Date.now() - date.getTime();
  if (elapsed < 60_000) return "JUST NOW";
  if (elapsed < 3_600_000) return `${Math.floor(elapsed / 60_000)} MIN AGO`;
  if (elapsed < 86_400_000) return `${Math.floor(elapsed / 3_600_000)} HRS AGO`;
  return date.toLocaleDateString([], { day: "numeric", month: "short" }).toUpperCase();
}

function CommunityChat() {
  const qc = useQueryClient();
  const list = useServerFn(listCommunityMessages);
  const post = useServerFn(postCommunityMessage);
  const configFn = useServerFn(getCommunityConfig);
  const [body, setBody] = useState("");
  const [tab, setTab] = useState<BulletinTab>("recent");

  const cfg = useQuery({ queryKey: ["community-config"], queryFn: () => configFn({}), staleTime: 30_000 });
  const q = useQuery({
    queryKey: ["community-messages"],
    queryFn: () => list({}),
    enabled: cfg.data?.community_chat_enabled === true,
    refetchInterval: 15_000,
  });

  const send = useMutation({
    mutationFn: (message: string) => post({ data: { body: message } }),
    onSuccess: () => {
      setBody("");
      void qc.invalidateQueries({ queryKey: ["community-messages"] });
      toast.success("Your update is on the board.");
    },
    onError: error => toast.error(error instanceof Error ? error.message : "Your update could not be posted."),
  });

  const messages = (q.data ?? []).filter((message: any) => {
    const age = Date.now() - new Date(message.created_at).getTime();
    return tab === "recent" ? age <= 7 * 24 * 60 * 60 * 1000 : age > 7 * 24 * 60 * 60 * 1000;
  }).slice().reverse();

  return (
    <div className="min-h-screen bg-[#070707] pb-28 text-white">
      <AppHeader />
      <main className="mx-auto max-w-2xl px-4 pb-8 pt-5 sm:px-6">
        <div className="relative overflow-hidden rounded-[28px] border border-orange-400/20 bg-[radial-gradient(ellipse_at_top_right,rgba(255,119,24,.2),transparent_52%),linear-gradient(145deg,#17120e,#0b0b0c_65%)] p-5 sm:p-7">
          <div className="absolute -right-8 -top-12 h-44 w-44 rounded-full bg-orange-500/10 blur-3xl" />
          <div className="relative">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-orange-400/25 bg-orange-400/10 px-3 py-1.5 text-[9px] font-black tracking-[.2em] text-orange-200"><Megaphone className="h-3.5 w-3.5" /> DRAG X / BULLETIN</span>
              <span className="inline-flex items-center gap-1.5 text-[9px] font-bold tracking-[.15em] text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,.8)]" /> LIVE UPDATES</span>
            </div>
            <h1 className="display mt-7 text-4xl leading-none tracking-[-.04em] sm:text-5xl">THE PLAYER<br /><span className="text-primary">BULLETIN.</span></h1>
            <p className="mt-3 max-w-md text-xs leading-6 text-white/55">The community noticeboard. Share a quick update, ask the players, and catch what’s happening across DRAG X.</p>
            <div className="mt-5 flex items-center gap-4 text-[10px] font-semibold text-white/45"><span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-primary" /> PLAYER COMMUNITY</span><span className="inline-flex items-center gap-1.5"><Radio className="h-3.5 w-3.5 text-primary" /> AUTO-REFRESH</span></div>
          </div>
        </div>

        {!cfg.data?.community_chat_enabled ? (
          <Panel className="mt-5 border-white/10 p-7 text-center">
            <Megaphone className="mx-auto h-8 w-8 text-primary" />
            <h2 className="display mt-3 text-xl">THE BOARD IS PAUSED</h2>
            <p className="mt-2 text-xs leading-5 text-white/40">Community updates are temporarily unavailable. Check back soon.</p>
          </Panel>
        ) : (
          <>
            <section className="mt-5 rounded-3xl border border-white/10 bg-[#101010] p-4 shadow-[0_16px_50px_rgba(0,0,0,.25)] sm:p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-orange-400/20 bg-orange-400/10 text-primary"><Sparkles className="h-5 w-5" /></div>
                <div className="min-w-0"><p className="text-sm font-bold">Write a bulletin</p><p className="mt-0.5 text-[10px] text-white/40">Share something useful with the players</p></div>
              </div>
              <form onSubmit={event => { event.preventDefault(); if (body.trim() && !send.isPending) send.mutate(body.trim()); }} className="mt-4">
                <textarea value={body} onChange={event => setBody(event.target.value)} maxLength={1200} rows={3} placeholder="What’s happening in your game today?" className="min-h-24 w-full resize-y rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-white/25 focus:border-orange-400/50" />
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-[9px] tabular-nums text-white/30">{body.length}/1200</span>
                  <button type="submit" disabled={!body.trim() || send.isPending} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-[10px] font-black tracking-[.12em] text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40">{send.isPending ? "POSTING…" : "POST UPDATE"} <Send className="h-3.5 w-3.5" /></button>
                </div>
              </form>
            </section>

            <div className="mt-7 flex items-end justify-between gap-3">
              <div><p className="text-[9px] font-black tracking-[.24em] text-primary">FROM THE COMMUNITY</p><h2 className="display mt-1 text-2xl">THE BOARD</h2></div>
              <span className="text-[9px] font-bold tracking-[.12em] text-white/30">{q.data?.length ?? 0} UPDATES</span>
            </div>
            <div className="mt-4 flex rounded-xl border border-white/10 bg-white/[.035] p-1">
              <button onClick={() => setTab("recent")} className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-[10px] font-black tracking-[.13em] transition ${tab === "recent" ? "bg-orange-400/15 text-orange-200 shadow-sm" : "text-white/40 hover:text-white/75"}`}><Clock3 className="h-3.5 w-3.5" /> RECENT</button>
              <button onClick={() => setTab("archive")} className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-[10px] font-black tracking-[.13em] transition ${tab === "archive" ? "bg-orange-400/15 text-orange-200 shadow-sm" : "text-white/40 hover:text-white/75"}`}><Archive className="h-3.5 w-3.5" /> ARCHIVE</button>
            </div>

            <div className="mt-4 space-y-3">
              {q.isLoading ? <div className="rounded-2xl border border-white/10 bg-white/[.025] py-12 text-center text-xs text-white/35">Loading the board…</div> : q.isError ? <div className="rounded-2xl border border-red-400/20 bg-red-400/[.04] p-5 text-center text-xs text-red-200/70">The board could not load. Please refresh and try again.</div> : messages.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-white/[.02] px-5 py-12 text-center">
                  <Archive className="mx-auto h-7 w-7 text-white/25" />
                  <p className="mt-3 text-sm font-bold">{tab === "recent" ? "No updates yet" : "Nothing in the archive yet"}</p>
                  <p className="mt-1 text-xs text-white/35">{tab === "recent" ? "Be the first player to post an update." : "Updates older than seven days will appear here."}</p>
                </div>
              ) : messages.map((message: any) => (
                <article key={message.id} className="group rounded-2xl border border-white/[.09] bg-[linear-gradient(135deg,rgba(255,255,255,.045),rgba(255,255,255,.018))] p-4 transition hover:border-orange-400/25 sm:p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-orange-400/20 bg-orange-400/10 text-sm font-black text-orange-200">{String(message.username || "P").slice(0, 1).toUpperCase()}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1"><b className="truncate text-xs text-white">{message.username || "Player"}</b><span className="rounded-full bg-orange-400/10 px-2 py-0.5 text-[8px] font-bold tracking-[.12em] text-orange-200/80">PLAYER UPDATE</span></div>
                      <time className="mt-1 block text-[9px] font-medium tracking-[.08em] text-white/30">{formatPostTime(message.created_at)}</time>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-white/20 transition group-hover:text-primary" />
                  </div>
                  <p className="mt-4 whitespace-pre-wrap break-words text-[13px] leading-6 text-white/75">{message.body}</p>
                  <div className="mt-4 flex items-center gap-2 border-t border-white/[.06] pt-3 text-[9px] font-bold tracking-[.12em] text-white/30"><Megaphone className="h-3.5 w-3.5 text-primary/70" /> SHARED WITH THE DRAG X COMMUNITY</div>
                </article>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
