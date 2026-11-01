import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import {
  Archive, ArrowUpRight, Bell, ChevronRight, Clock3, Gamepad2, HelpCircle,
  Megaphone, Radio, Search, Send, Settings2, SlidersHorizontal, Sparkles,
  Target, Users,
} from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/app-header";
import { Panel } from "@/components/dx";
import { listCommunityMessages, postCommunityMessage, getCommunityConfig } from "@/lib/community.functions";

export const Route = createFileRoute("/chat")({
  ssr: false,
  head: () => ({ meta: [{ title: "DRAG X — Community Bulletin" }] }),
  component: CommunityChat,
});

type BulletinTab = "recent" | "archive";
type Topic = "all" | "settings" | "hud" | "gameplay" | "help";

const topics: { id: Topic; label: string; Icon: typeof Target }[] = [
  { id: "all", label: "All updates", Icon: Users },
  { id: "settings", label: "Settings", Icon: SlidersHorizontal },
  { id: "hud", label: "HUD", Icon: Gamepad2 },
  { id: "gameplay", label: "Gameplay", Icon: Target },
  { id: "help", label: "Help", Icon: HelpCircle },
];

function formatPostTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "JUST NOW";
  const elapsed = Date.now() - date.getTime();
  if (elapsed < 60_000) return "JUST NOW";
  if (elapsed < 3_600_000) return `${Math.floor(elapsed / 60_000)} MIN AGO`;
  if (elapsed < 86_400_000) return `${Math.floor(elapsed / 3_600_000)} HRS AGO`;
  return date.toLocaleDateString([], { day: "numeric", month: "short" }).toUpperCase();
}

function matchesTopic(body: string, topic: Topic) {
  if (topic === "all") return true;
  const value = body.toLowerCase();
  const patterns: Record<Exclude<Topic, "all">, RegExp> = {
    settings: /sensitiv|setting|dpi|aim|drag|control|calibrat/,
    hud: /\bhud\b|layout|button|customiz/,
    gameplay: /game|match|rank|weapon|squad|headshot|recoil|fps|frame/,
    help: /help|question|how do|issue|problem|support|stuck|error/,
  };
  return patterns[topic].test(value);
}

function CommunityChat() {
  const qc = useQueryClient();
  const list = useServerFn(listCommunityMessages);
  const post = useServerFn(postCommunityMessage);
  const configFn = useServerFn(getCommunityConfig);
  const [body, setBody] = useState("");
  const [tab, setTab] = useState<BulletinTab>("recent");
  const [topic, setTopic] = useState<Topic>("all");
  const [search, setSearch] = useState("");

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

  const messages = useMemo(() => (q.data ?? []).filter((message: any) => {
    const age = Date.now() - new Date(message.created_at).getTime();
    const inTab = tab === "recent" ? age <= 7 * 24 * 60 * 60 * 1000 : age > 7 * 24 * 60 * 60 * 1000;
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || `${message.username ?? ""} ${message.body ?? ""}`.toLowerCase().includes(query);
    return inTab && matchesTopic(message.body ?? "", topic) && matchesSearch;
  }).slice().reverse(), [q.data, tab, topic, search]);

  return (
    <div className="min-h-screen bg-[#070707] pb-28 text-white">
      <AppHeader />
      <main className="mx-auto max-w-3xl px-4 pb-10 pt-5 sm:px-6">
        <div className="relative overflow-hidden rounded-[28px] border border-orange-400/20 bg-[radial-gradient(ellipse_at_top_right,rgba(255,119,24,.22),transparent_48%),linear-gradient(135deg,#1b120c,#0c0c0d_65%)] p-5 sm:p-7">
          <div className="absolute -right-12 -top-14 h-48 w-48 rounded-full bg-orange-500/10 blur-3xl" />
          <div className="relative flex items-start justify-between gap-4">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-2 rounded-full border border-orange-400/25 bg-orange-400/10 px-3 py-1.5 text-[9px] font-black tracking-[.2em] text-orange-200"><Megaphone className="h-3.5 w-3.5" /> DRAG X COMMUNITY</span>
              <h1 className="display mt-5 text-4xl leading-[.98] tracking-[-.045em] sm:text-5xl">COMMUNITY<br /><span className="text-primary">BULLETIN.</span></h1>
              <p className="mt-3 max-w-md text-xs leading-6 text-white/55">Player updates, setup discoveries and conversations from across the DRAG X community.</p>
            </div>
            <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-orange-400/25 bg-black/30 text-primary sm:flex"><Radio className="h-6 w-6" /></div>
          </div>
          <div className="relative mt-5 flex flex-wrap items-center gap-2 text-[9px] font-bold tracking-[.12em] text-white/45">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-2"><Users className="h-3.5 w-3.5 text-primary" /> PLAYER COMMUNITY</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-2"><Bell className="h-3.5 w-3.5 text-primary" /> UPDATES REFRESH AUTOMATICALLY</span>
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
                <div className="min-w-0"><p className="text-sm font-bold">Post to the board</p><p className="mt-0.5 text-[10px] text-white/40">Share a useful update with other players</p></div>
              </div>
              <form onSubmit={event => { event.preventDefault(); if (body.trim() && !send.isPending) send.mutate(body.trim()); }} className="mt-4">
                <textarea value={body} onChange={event => setBody(event.target.value)} maxLength={1200} rows={3} placeholder="Share a setup tip, ask a question or post a game update…" className="min-h-24 w-full resize-y rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-white/25 focus:border-orange-400/50" />
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-[9px] tabular-nums text-white/30">{body.length}/1200 characters</span>
                  <button type="submit" disabled={!body.trim() || send.isPending} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-[10px] font-black tracking-[.12em] text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40">{send.isPending ? "POSTING…" : "PUBLISH UPDATE"} <Send className="h-3.5 w-3.5" /></button>
                </div>
              </form>
            </section>

            <section className="mt-7">
              <div className="flex items-end justify-between gap-3">
                <div><p className="text-[9px] font-black tracking-[.24em] text-primary">EXPLORE THE COMMUNITY</p><h2 className="display mt-1 text-2xl">THE BOARD</h2></div>
                <span className="text-[9px] font-bold tracking-[.12em] text-white/30">{messages.length} SHOWN</span>
              </div>
              <div className="mt-4 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {topics.map(({ id, label, Icon }) => (
                  <button key={id} type="button" onClick={() => setTopic(id)} aria-pressed={topic === id} className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2.5 text-[10px] font-bold transition ${topic === id ? "border-orange-400/45 bg-orange-400/15 text-orange-100" : "border-white/10 bg-white/[.035] text-white/45 hover:border-white/20 hover:text-white/80"}`}>
                    <Icon className="h-3.5 w-3.5" />{label}
                  </button>
                ))}
              </div>
              <label className="mt-3 flex items-center gap-3 rounded-2xl border border-white/10 bg-[#101010] px-4 py-3 focus-within:border-orange-400/40">
                <Search className="h-4 w-4 shrink-0 text-white/35" />
                <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search updates or player names…" className="min-w-0 flex-1 bg-transparent text-xs text-white outline-none placeholder:text-white/30" />
                {search && <button type="button" onClick={() => setSearch("")} className="text-[10px] font-bold text-primary">CLEAR</button>}
              </label>
              <div className="mt-4 flex items-center justify-between gap-3 border-b border-white/[.08] pb-3">
                <div className="flex gap-1 rounded-xl bg-white/[.04] p-1">
                  <button type="button" onClick={() => setTab("recent")} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-[10px] font-black transition ${tab === "recent" ? "bg-orange-400/15 text-orange-100" : "text-white/40"}`}><Clock3 className="h-3.5 w-3.5" /> RECENT</button>
                  <button type="button" onClick={() => setTab("archive")} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-[10px] font-black transition ${tab === "archive" ? "bg-orange-400/15 text-orange-100" : "text-white/40"}`}><Archive className="h-3.5 w-3.5" /> ARCHIVE</button>
                </div>
                <span className="text-[9px] font-bold tracking-[.12em] text-white/25">AUTO-REFRESH · 15 SEC</span>
              </div>
            </section>

            <div className="mt-4 space-y-3">
              {q.isLoading ? <div className="rounded-2xl border border-white/10 bg-white/[.025] py-12 text-center text-xs text-white/35">Loading the board…</div> : q.isError ? <div className="rounded-2xl border border-red-400/20 bg-red-400/[.04] p-5 text-center text-xs text-red-200/70">The board could not load. Please refresh and try again.</div> : messages.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-white/[.02] px-5 py-12 text-center">
                  <Archive className="mx-auto h-7 w-7 text-white/25" />
                  <p className="mt-3 text-sm font-bold">No matching updates</p>
                  <p className="mt-1 text-xs text-white/35">Try another topic or search term, or be the first to post.</p>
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
                  <p className="mt-3 whitespace-pre-wrap break-words text-[13px] leading-6 text-white/75">{message.body}</p>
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
