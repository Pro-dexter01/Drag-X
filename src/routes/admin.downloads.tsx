import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Download, Edit3, ExternalLink, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/AdminShell";
import { Field, NeonButton, Panel, inputClass } from "@/components/dx";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/downloads")({
  head: () => ({ meta: [{ title: "Download Manager — DRAG X" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: DownloadManagerPage,
});

type DownloadRow = { id: string; title: string; description: string; category: string; version: string; size_label: string; mediafire_url: string; enabled: boolean; download_count: number; created_at: string };
type Draft = { title: string; description: string; category: string; version: string; size_label: string; mediafire_url: string; allowed_plans: string[] };
const PLAN_OPTIONS = [{ value: "DAILY", label: "Daily" }, { value: "WEEKLY", label: "Weekly" }, { value: "MONTHLY", label: "Monthly" }];
const EMPTY: Draft = { title: "", description: "", category: "EXTERNAL_SETTINGS", version: "v1", size_label: "", mediafire_url: "", allowed_plans: ["DAILY", "WEEKLY", "MONTHLY"] };
const db = supabase as any;

function DownloadManagerPage() {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["admin-download-catalog"], queryFn: async () => {
    const { data, error } = await db.from("download_catalog").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as DownloadRow[];
  }, retry: false });

  const save = useMutation({ mutationFn: async () => {
    const title = draft.title.trim();
    const url = draft.mediafire_url.trim();
    if (title.length < 2) throw new Error("Enter a file title.");
    let parsed: URL;
    try { parsed = new URL(url); } catch { throw new Error("Enter a valid MediaFire share link."); }
    if (parsed.protocol !== "https:" || !/(^|\.)mediafire\.com$/i.test(parsed.hostname) || !/^\/(file|view|download)\//i.test(parsed.pathname)) throw new Error("Use a secure MediaFire file, view or download link.");
    if (!draft.allowed_plans.length) throw new Error("Select at least one access package.");
    const payload = { ...draft, title, mediafire_url: url, updated_at: new Date().toISOString() };
    const result = editing
      ? await db.from("download_catalog").update(payload).eq("id", editing)
      : await db.from("download_catalog").insert({ ...payload, created_by: (await supabase.auth.getUser()).data.user?.id ?? null });
    if (result.error) throw result.error;
    return true;
  }, onSuccess: () => { toast.success(editing ? "Download updated." : "Download published."); setDraft(EMPTY); setEditing(null); qc.invalidateQueries({ queryKey: ["admin-download-catalog"] }); }, onError: e => toast.error(e instanceof Error ? e.message : "Could not save download.") });

  const action = useMutation({ mutationFn: async ({ id, type, enabled }: { id: string; type: "toggle" | "delete"; enabled?: boolean }) => {
    const result = type === "delete" ? await db.from("download_catalog").delete().eq("id", id) : await db.from("download_catalog").update({ enabled, updated_at: new Date().toISOString() }).eq("id", id);
    if (result.error) throw result.error;
  }, onSuccess: () => { toast.success("Download catalogue updated."); qc.invalidateQueries({ queryKey: ["admin-download-catalog"] }); }, onError: e => toast.error(e instanceof Error ? e.message : "Action failed.") });

  const rows = q.data ?? [];
  const activeCount = useMemo(() => rows.filter(x => x.enabled).length, [rows]);
  const edit = (row: DownloadRow) => { setEditing(row.id); setDraft({ title: row.title, description: row.description, category: row.category, version: row.version, size_label: row.size_label, mediafire_url: row.mediafire_url, allowed_plans: Array.isArray((row as any).allowed_plans) && (row as any).allowed_plans.length ? (row as any).allowed_plans : ["DAILY", "WEEKLY", "MONTHLY"] }); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const field = (key: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setDraft(v => ({ ...v, [key]: e.target.value }));

  return <AdminShell title="DOWNLOAD MANAGER">
    <div className="mb-5 grid gap-3 sm:grid-cols-3">
      <Panel><p className="text-[10px] tracking-widest text-muted-foreground">TOTAL FILES</p><p className="mt-2 text-2xl font-black text-foreground">{rows.length}</p></Panel>
      <Panel><p className="text-[10px] tracking-widest text-muted-foreground">PUBLISHED</p><p className="mt-2 text-2xl font-black text-primary">{activeCount}</p></Panel>
      <Panel><p className="text-[10px] tracking-widest text-muted-foreground">TOTAL DOWNLOAD CLICKS</p><p className="mt-2 text-2xl font-black text-foreground">{rows.reduce((n,x)=>n+Number(x.download_count||0),0)}</p></Panel>
    </div>
    <Panel>
      <div className="flex items-center gap-2"><Plus className="h-4 w-4 text-primary"/><h2 className="display text-sm tracking-widest">{editing ? "EDIT DOWNLOAD" : "ADD MEDIAFIRE DOWNLOAD"}</h2></div>
      <p className="mt-2 text-xs text-muted-foreground">Upload the file to MediaFire first, then paste its share link here. Publishing makes it visible in the public Download Center for users with active File Support.</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <Field label="File title"><input className={inputClass} value={draft.title} onChange={field("title")} placeholder="e.g. DRAG X Sensitivity Pack"/></Field>
        <Field label="Category"><select className={inputClass} value={draft.category} onChange={field("category")}><option value="EXTERNAL_SETTINGS">External Settings</option><option value="SENSITIVITY">Sensitivity</option><option value="HUD">HUD</option><option value="CONFIG">Config</option><option value="TOOLS">Tools</option><option value="UPDATE">Updates</option></select></Field>
        <Field label="Version"><input className={inputClass} value={draft.version} onChange={field("version")} placeholder="v1.0"/></Field>
        <Field label="File size (optional)"><input className={inputClass} value={draft.size_label} onChange={field("size_label")} placeholder="e.g. 12 MB"/></Field>
        <div className="md:col-span-2"><Field label="MediaFire share link" hint="Use the HTTPS link copied from MediaFire."><input className={inputClass} type="url" value={draft.mediafire_url} onChange={field("mediafire_url")} placeholder="https://www.mediafire.com/file/..."/></Field></div>
        <div className="md:col-span-2"><Field label="Description"><textarea className={inputClass} rows={3} value={draft.description} onChange={field("description")} placeholder="What this file contains and supported devices."/></Field></div>
        <div className="md:col-span-2 rounded-xl border border-border p-4"><p className="text-xs font-bold tracking-widest text-foreground">WHO CAN ACCESS THIS FILE?</p><p className="mt-1 text-[11px] leading-5 text-muted-foreground">Every active File Support subscriber on any selected duration can access this file. Prices are managed separately under Admin → Payments.</p><div className="mt-3 flex flex-wrap gap-4">{PLAN_OPTIONS.map(plan => <label key={plan.value} className="flex items-center gap-2 text-xs text-foreground"><input type="checkbox" checked={draft.allowed_plans.includes(plan.value)} onChange={e => setDraft(v => ({ ...v, allowed_plans: e.target.checked ? [...v.allowed_plans, plan.value] : v.allowed_plans.filter(x => x !== plan.value) }))} className="accent-orange-500"/>{plan.label}</label>)}</div></div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2"><NeonButton onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? "SAVING…" : editing ? "SAVE CHANGES" : "PUBLISH DOWNLOAD"}</NeonButton><button type="button" onClick={()=>{setDraft(EMPTY);setEditing(null);}} className="rounded-lg border border-border px-4 py-2 text-xs text-muted-foreground">CLEAR</button></div>
    </Panel>
    <Panel className="mt-5">
      <h2 className="display text-sm tracking-widest">PUBLISHED FILE CATALOGUE</h2>
      <div className="mt-4 space-y-3">
        {rows.map(row => <div key={row.id} className="rounded-xl border border-border p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="text-sm font-bold text-foreground">{row.title}</p><span className="rounded-full border border-border px-2 py-0.5 text-[9px] tracking-wider text-muted-foreground">{row.category === "FILES" ? "EXTERNAL SETTINGS" : row.category.replaceAll("_", " ")}</span><span className={`rounded-full px-2 py-0.5 text-[9px] tracking-wider ${row.enabled?"bg-primary/10 text-primary":"bg-white/5 text-muted-foreground"}`}>{row.enabled?"PUBLISHED":"HIDDEN"}</span></div><p className="mt-1 text-xs text-muted-foreground">{row.version} {row.size_label ? "· "+row.size_label : ""} · {row.download_count} clicks</p>{row.description&&<p className="mt-2 text-xs leading-5 text-muted-foreground">{row.description}</p>}<p className="mt-2 text-[10px] tracking-wider text-primary">ACCESS: {((row as any).allowed_plans?.length ? (row as any).allowed_plans : ["DAILY","WEEKLY","MONTHLY"]).map((x:string)=>x).join(" · ")}</p><a href={row.mediafire_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[10px] text-primary">OPEN MEDIAFIRE LINK <ExternalLink className="h-3 w-3"/></a></div>
            <div className="flex flex-wrap gap-2"><button type="button" onClick={()=>edit(row)} className="rounded-lg border border-border p-2 text-muted-foreground hover:text-primary" aria-label="Edit download"><Edit3 className="h-4 w-4"/></button><button type="button" onClick={()=>action.mutate({id:row.id,type:"toggle",enabled:!row.enabled})} className="rounded-lg border border-border px-3 py-2 text-[10px] text-muted-foreground">{row.enabled?"HIDE":"PUBLISH"}</button><button type="button" onClick={()=>{if(window.confirm("Permanently remove this download?"))action.mutate({id:row.id,type:"delete"});}} className="rounded-lg border border-red-500/20 p-2 text-red-400" aria-label="Delete download"><Trash2 className="h-4 w-4"/></button></div>
          </div>
        </div>)}
        {rows.length===0&&<p className="text-xs text-muted-foreground">No downloads yet. Add a MediaFire link above to publish the first file.</p>}
      </div>
    </Panel>
  </AdminShell>;
}
