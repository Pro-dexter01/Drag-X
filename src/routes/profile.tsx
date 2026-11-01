import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, useEffect } from "react";
import { LogOut, UserRound, Copy } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/app-header";
import { Field, NeonButton, Panel, inputClass } from "@/components/dx";
import { supabase } from "@/integrations/supabase/client";
import { getMyCommunityProfile, updateCommunityUsername } from "@/lib/community.functions";
export const Route=createFileRoute("/profile")({ssr:false,component:Profile});
function Profile(){
 const nav=useNavigate(),get=useServerFn(getMyCommunityProfile),save=useServerFn(updateCommunityUsername);
 const q=useQuery({queryKey:["my-community-profile"],queryFn:()=>get(),retry:false});
 const [username,setUsername]=useState("");
 useEffect(()=>{if(q.data)setUsername(q.data.username||q.data.display_name||"")},[q.data]);
 async function saveName(){try{await save({data:{username}});toast.success("Username updated.");void q.refetch()}catch(e){toast.error(e instanceof Error?e.message:"Could not save username.")}}
 async function logout(){await supabase.auth.signOut();localStorage.removeItem("dragx.username");localStorage.removeItem("dragx.last-active");toast.success("Signed out.");void nav({to:"/account"})}
 return <div className="min-h-screen bg-[#050505] pb-24 text-white"><AppHeader/><main className="mx-auto max-w-xl px-4 pt-8"><p className="text-[9px] tracking-[.3em] text-primary">DRAG X / ACCOUNT</p><h1 className="display mt-2 text-3xl">YOUR PROFILE.</h1><Link to="/premium" className="mt-4 inline-flex items-center rounded-xl border border-primary/25 bg-primary/[.07] px-4 py-2 text-[10px] font-black tracking-[.16em] text-primary transition hover:bg-primary/15">VIEW PREMIUM PLANS</Link><Panel className="mt-6 p-6"><div className="flex items-center gap-3"><UserRound className="h-9 w-9 text-primary"/><div><b>{q.data?.username||"Loading profile…"}</b><p className="text-[10px] text-white/40">Your public community identity</p><button type="button" onClick={()=>{if(q.data?.member_id){void navigator.clipboard.writeText(q.data.member_id);toast.success("Member ID copied.")}}} className="mt-1 inline-flex items-center gap-1 font-mono text-[10px] text-primary">{q.data?.member_id||"Generating Member ID"} <Copy className="h-3 w-3"/></button></div></div><div className="mt-6"><Field label="Username"><input className={inputClass} value={username} onChange={e=>setUsername(e.target.value)} maxLength={20}/></Field><NeonButton className="mt-3" onClick={()=>void saveName()}>SAVE USERNAME</NeonButton></div><div className="mt-6 rounded-xl border border-white/10 p-3 text-xs text-white/45">Your account remains signed in until you choose to sign out. Long inactivity can expire your session.</div><button onClick={()=>void logout()} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/20 p-3 text-xs font-bold text-red-300"><LogOut className="h-4 w-4"/>SIGN OUT</button></Panel><p className="mt-4 text-center text-xs text-white/40">New here? <Link to="/account" className="text-primary">Create an account</Link></p></main></div>
}
