import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { ExternalLink, Link2, Plus, Save, Trash2, Users } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { Field, NeonButton, Panel, inputClass } from "@/components/dx";
import { adminDeleteSocialLink, adminSaveSocialLink, adminSocialLinks } from "@/lib/admin.functions";
import { SOCIAL_PLATFORMS } from "@/lib/schemas";

export const Route = createFileRoute("/admin/social")({
  head: () => ({ meta: [{ title: "Social Channels — DRAG X Admin" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: SocialChannelsPage,
});

type SocialLink = { id: string; platform: typeof SOCIAL_PLATFORMS[number]; label: string | null; url: string; action_text: string | null; active: boolean; sort_order: number };
const empty = { platform: "WHATSAPP" as typeof SOCIAL_PLATFORMS[number], label: "", url: "", action_text: "Join channel", active: true, sort_order: 0 };

function SocialChannelsPage() {
  const qc = useQueryClient();
  const list = useServerFn(adminSocialLinks);
  const save = useServerFn(adminSaveSocialLink);
  const remove = useServerFn(adminDeleteSocialLink);
  const q = useQuery({ queryKey: ["admin-social-links"], queryFn: () => list({}), retry: false });
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState(empty);
  const [formOpen, setFormOpen] = useState(false);
  const m = useMutation({
    mutationFn: (payload: any) => save({ data: payload }),
    onSuccess: () => { toast.success("Social channel saved."); setFormOpen(false); setEditing(null); void qc.invalidateQueries({ queryKey: ["admin-social-links"] }); void qc.invalidateQueries({ queryKey: ["social-links"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save channel."),
  });
  const del = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => { toast.success("Channel removed."); void qc.invalidateQueries({ queryKey: ["admin-social-links"] }); void qc.invalidateQueries({ queryKey: ["social-links"] }); },
    onError: () => toast.error("Could not remove channel."),
  });
  function startNew() { setEditing(null); setDraft(empty); setFormOpen(true); }
  function startEdit(item: SocialLink) { setEditing(item.id); setDraft({ platform: item.platform, label: item.label ?? "", url: item.url, action_text: item.action_text ?? "", active: item.active, sort_order: item.sort_order }); setFormOpen(true); }
  function submit(e: React.FormEvent) { e.preventDefault(); if (!draft.url.trim()) return toast.error("Enter the social channel URL."); m.mutate({ ...(editing ? { id: editing } : {}), ...draft, label: draft.label.trim() || null, action_text: draft.action_text.trim() || null, sort_order: Number(draft.sort_order) }); }
  const links = (q.data ?? []) as SocialLink[];
  return <AdminShell title="SOCIAL CHANNELS">
    <div className="space-y-6">
      <section className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/[.09] to-transparent p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div><div className="flex items-center gap-2 text-primary"><Users className="h-4 w-4"/><span className="text-[9px] font-bold tracking-[.22em]">COMMUNITY / OFFICIAL CHANNELS</span></div><h2 className="mt-3 text-xl font-semibold text-white">Manage your social links</h2><p className="mt-2 max-w-2xl text-xs leading-6 text-white/45">Add the official DRAG X channels shown in the Premium trial popup. Active channels appear as clickable platform icons. You can edit, disable, reorder, or remove each link.</p></div>
          <button onClick={startNew} className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-black transition hover:brightness-110"><Plus className="h-4 w-4"/> ADD CHANNEL</button>
        </div>
      </section>
      {formOpen && <Panel><form onSubmit={submit} className="space-y-4">
        <div className="flex items-center justify-between"><h3 className="text-sm font-semibold text-white">{editing ? "Edit channel" : "Add official channel"}</h3><button type="button" onClick={() => setFormOpen(false)} className="text-xs text-white/45 hover:text-white">Cancel</button></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Platform"><select className={inputClass} value={draft.platform} onChange={e=>setDraft(v=>({...v,platform:e.target.value as typeof SOCIAL_PLATFORMS[number]}))}>{SOCIAL_PLATFORMS.map(p=><option key={p} value={p}>{p}</option>)}</select></Field>
          <Field label="Display name (optional)"><input className={inputClass} value={draft.label} placeholder="DRAG X Official" onChange={e=>setDraft(v=>({...v,label:e.target.value}))}/></Field>
          <div className="sm:col-span-2"><Field label="Full channel URL"><input className={inputClass} type="url" required value={draft.url} placeholder="https://..." onChange={e=>setDraft(v=>({...v,url:e.target.value}))}/></Field></div>
          <Field label="Popup action label"><input className={inputClass} value={draft.action_text} placeholder="Join channel" onChange={e=>setDraft(v=>({...v,action_text:e.target.value}))}/></Field>
          <Field label="Display order (lower appears first)"><input className={inputClass} type="number" min="0" max="999" value={draft.sort_order} onChange={e=>setDraft(v=>({...v,sort_order:Number(e.target.value)}))}/></Field>
        </div>
        <label className="flex items-center gap-3 text-xs text-white/70"><input type="checkbox" checked={draft.active} onChange={e=>setDraft(v=>({...v,active:e.target.checked}))}/> Show this channel in the user popup</label>
        <NeonButton disabled={m.isPending}><Save className="mr-2 inline h-4 w-4"/>{m.isPending ? "Saving…" : "Save Channel"}</NeonButton>
      </form></Panel>}
      <div className="flex items-center justify-between"><div><h3 className="text-sm font-semibold text-white">Configured channels</h3><p className="mt-1 text-[11px] text-white/35">{links.length} channel{links.length===1?"":"s"} configured</p></div><button onClick={()=>void q.refetch()} className="text-[10px] font-semibold tracking-wider text-primary">REFRESH</button></div>
      {q.isLoading ? <Panel><p className="text-xs text-white/40">Loading channels…</p></Panel> : links.length ? <div className="grid gap-3">{links.map(item=><Panel key={item.id}><div className="flex flex-col gap-4 sm:flex-row sm:items-center"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/[.07] text-primary"><Link2 className="h-5 w-5"/></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="text-sm font-semibold text-white">{item.label || item.platform}</p><span className="rounded-full border border-white/10 px-2 py-1 text-[8px] tracking-wider text-white/45">{item.platform}</span><span className={item.active?"text-[9px] font-bold text-emerald-400":"text-[9px] font-bold text-white/30"}>{item.active?"ACTIVE":"HIDDEN"}</span></div><a href={item.url} target="_blank" rel="noreferrer" className="mt-1 flex max-w-full items-center gap-1 truncate text-[11px] text-white/40 hover:text-primary">{item.url}<ExternalLink className="h-3 w-3 shrink-0"/></a><p className="mt-1 text-[10px] text-white/30">Order {item.sort_order} · {item.action_text || "No action label"}</p></div><div className="flex gap-2"><button onClick={()=>startEdit(item)} className="rounded-lg border border-white/10 px-3 py-2 text-[10px] font-semibold text-white/70 hover:border-primary/40 hover:text-primary">EDIT</button><button onClick={()=>{if(window.confirm("Remove this social channel?"))del.mutate(item.id)}} disabled={del.isPending} className="rounded-lg border border-red-400/15 px-3 py-2 text-[10px] font-semibold text-red-300/70 hover:bg-red-400/10"><Trash2 className="h-3.5 w-3.5"/></button></div></div></Panel>)}</div> : <Panel><div className="py-8 text-center"><Users className="mx-auto h-7 w-7 text-white/20"/><p className="mt-3 text-sm font-semibold text-white/75">No social channels yet</p><p className="mt-1 text-xs text-white/35">Add WhatsApp, Telegram, Instagram, TikTok, YouTube, or your official website.</p><button onClick={startNew} className="mt-4 rounded-xl bg-primary px-4 py-2.5 text-[10px] font-bold text-black">ADD FIRST CHANNEL</button></div></Panel>}
    </div>
  </AdminShell>;
}
