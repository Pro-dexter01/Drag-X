import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, ExternalLink, FileArchive, LockKeyhole } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/downloads")({
  head: () => ({ meta: [{ title: "Download Center — DRAG X" }, { name: "description", content: "Download files published by DRAG X." }] }),
  component: DownloadsPage,
});
const db = supabase as any;

function DownloadsPage() {
  const q = useQuery({ queryKey: ["dragx-download-access"], queryFn: async () => {
    const { data: auth } = await supabase.auth.getUser();
    const user = auth.user;
    if (!user) return { user: null, allowed: false, files: [] as any[] };
    const { data: entitlements, error: entitlementError } = await db.from("entitlements").select("features,status,expires_at,plan").eq("user_id", user.id).eq("status", "ACTIVE").gt("expires_at", new Date().toISOString()).order("expires_at", { ascending: false });
    if (entitlementError) throw entitlementError;
    const activePlans = [...new Set((entitlements ?? []).filter((e: any) => e.features?.file_support === true).map((e: any) => String(e.plan ?? "").toUpperCase()).filter((plan: string) => ["DAILY", "WEEKLY", "MONTHLY"].includes(plan)))];
    const allowed = activePlans.length > 0;
    if (!allowed) return { user, allowed: false, files: [] as any[] };
    const { data: files, error: filesError } = await db.from("download_catalog").select("id,title,description,category,version,size_label,mediafire_url,download_count,allowed_plans").eq("enabled", true).overlaps("allowed_plans", activePlans).order("created_at", { ascending: false });
    if (filesError) throw filesError;
    return { user, allowed, files: files ?? [] };
  }, retry: false, staleTime: 20_000 });

  const openDownload = (file: any) => {
    window.open(file.mediafire_url, "_blank", "noopener,noreferrer");
    void db.rpc("increment_download_catalog_count", { file_id: file.id });
  };

  return <div className="min-h-screen bg-[#050505] text-white">
    <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,112,0,.10),transparent_55%)]"/>
    <AppHeader/>
    <main className="relative mx-auto max-w-6xl px-5 pb-24 pt-12 sm:px-8">
      <p className="text-[10px] font-black tracking-[.28em] text-primary">DRAG X / FILE DISTRIBUTION</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-4xl font-black tracking-tight sm:text-5xl">Download Center<span className="text-primary">.</span></h1><p className="mt-3 max-w-2xl text-sm leading-6 text-white/45">Official files shared by DRAG X. File Support access is required to open download links.</p></div><Link to="/premium" className="rounded-xl border border-primary/30 bg-primary/[.08] px-4 py-3 text-xs font-black tracking-wider text-primary">GET FILE SUPPORT</Link></div>
      {q.isLoading&&<div className="mt-10 rounded-2xl border border-white/10 p-6 text-sm text-white/45">Checking your File Support access…</div>}
      {q.isError&&<div className="mt-10 rounded-2xl border border-red-500/20 p-6 text-sm text-red-300">Could not load the download catalogue. Please refresh and try again.</div>}
      {!q.isLoading&&!q.isError&&!q.data?.allowed&&<div className="mt-10 rounded-2xl border border-primary/20 bg-primary/[.04] p-7"><LockKeyhole className="h-6 w-6 text-primary"/><h2 className="mt-4 text-xl font-bold">File Support required</h2><p className="mt-2 max-w-xl text-sm leading-6 text-white/45">{q.data?.user?"Your account does not currently have active File Support.":"Sign in and purchase File Support to access the published downloads."}</p><Link to="/premium" className="mt-5 inline-flex rounded-xl bg-primary px-5 py-3 text-xs font-black tracking-widest text-black">VIEW FILE SUPPORT OPTIONS</Link></div>}
      {q.data?.allowed&&<div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {q.data.files.map((file:any)=><article key={file.id} className="rounded-2xl border border-white/10 bg-white/[.025] p-5 transition hover:border-primary/30"><div className="flex items-start justify-between"><div className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/[.08] text-primary"><FileArchive className="h-5 w-5"/></div><span className="rounded-full border border-white/10 px-2 py-1 text-[9px] tracking-wider text-white/45">{file.category === "FILES" ? "EXTERNAL SETTINGS" : file.category.replaceAll("_", " ")}</span></div><h2 className="mt-5 text-base font-bold">{file.title}</h2><p className="mt-2 min-h-10 text-xs leading-5 text-white/40">{file.description||"Official DRAG X file."}</p><p className="mt-4 text-[10px] tracking-wider text-white/30">{file.version}{file.size_label?" · "+file.size_label:""}</p><button type="button" onClick={()=>openDownload(file)} className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-xs font-black tracking-widest text-black transition hover:brightness-110"><Download className="h-4 w-4"/> DOWNLOAD <ExternalLink className="h-3.5 w-3.5"/></button></article>)}
        {q.data.files.length===0&&<div className="rounded-2xl border border-white/10 p-6 text-sm text-white/45">No files have been published yet. Check back later.</div>}
      </div>}
    </main>
  </div>;
}
