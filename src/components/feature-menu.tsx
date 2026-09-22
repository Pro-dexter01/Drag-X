import { Link, useLocation } from "@tanstack/react-router";
import { ChevronDown, Gauge, Menu, MoveUpRight, Target, Wrench, X } from "lucide-react";
import { useState } from "react";

const items = [
  { to: "/username", label: "Calibration", icon: Gauge },
  { to: "/drag-test", label: "Drag Test", icon: Target },
  { to: "/training", label: "Training", icon: MoveUpRight },
] as const;

export function FeatureMenu() {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  if (location.pathname.startsWith("/admin")) return null;
  return <div className="relative">
    <button type="button" aria-label="Open DRAG X menu" onClick={() => setOpen(v => !v)} className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[.035] px-3 text-[9px] font-bold tracking-[.18em] text-white/60 transition hover:border-primary/30 hover:text-white sm:hidden">
      {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />} MENU
    </button>
    <div className="hidden items-center gap-1 rounded-2xl border border-white/10 bg-black/60 p-1.5 backdrop-blur-xl sm:flex">
      {items.map(({ to, label, icon: Icon }) => {
        const active = location.pathname === to || (to === "/username" && ["/username", "/premium", "/calibrate"].includes(location.pathname));
        return <Link key={to} to={to} className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-[8px] font-bold tracking-[.16em] transition ${active ? "bg-primary/10 text-primary" : "text-white/35 hover:bg-white/[.04] hover:text-white"}`}><Icon className="h-3.5 w-3.5" />{label}</Link>;
      })}
      <Link to={"/training#tools" as never} className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-[8px] font-bold tracking-[.16em] text-white/35 transition hover:bg-white/[.04] hover:text-white"><Wrench className="h-3.5 w-3.5" />TOOLS<ChevronDown className="h-3 w-3" /></Link>
    </div>
    {open ? <div className="absolute right-0 top-12 z-50 w-48 rounded-2xl border border-white/10 bg-[#090909] p-2 shadow-2xl shadow-black/60 sm:hidden">
      {items.map(({ to, label, icon: Icon }) => <Link key={to} to={to} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-[9px] font-bold tracking-[.14em] text-white/55 hover:bg-primary/[.07] hover:text-primary"><Icon className="h-4 w-4" />{label}</Link>)}
      <Link to={"/training#tools" as never} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-[9px] font-bold tracking-[.14em] text-white/55 hover:bg-primary/[.07] hover:text-primary"><Wrench className="h-4 w-4" />TOOLS</Link>
    </div> : null}
  </div>;
}
