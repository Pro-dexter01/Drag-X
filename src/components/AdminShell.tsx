import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Menu, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Logo } from "@/components/dx";
import { supabase } from "@/integrations/supabase/client";
import { adminMe } from "@/lib/admin.functions";

const NAV = [
  { to: "/admin", label: "OVERVIEW" },
  { to: "/admin/calibration", label: "CALIBRATION" },
  { to: "/admin/devices", label: "DEVICE DATA" },
  { to: "/admin/mobile-api", label: "MOBILE API" },
  { to: "/admin/premium", label: "PREMIUM" },
  { to: "/admin/payments", label: "PAYMENTS" },
  { to: "/admin/access-keys", label: "ACCESS KEYS" },
  { to: "/admin/music", label: "BACKGROUND MUSIC" },
  { to: "/admin/files", label: "FILES" },
  { to: "/admin/settings", label: "SETTINGS" },

  { to: "/admin/account", label: "ADMIN ACCOUNT" },
] as const;

export function AdminShell({ title, children }: { title: string; children: ReactNode }) {
  const navigate = useNavigate();
  const me = useServerFn(adminMe);
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const q = useQuery({ queryKey: ["admin-me"], queryFn: () => me({}), retry: false });

  useEffect(() => {
    if (q.isError) navigate({ to: "/admin/login", replace: true });
  }, [q.isError, navigate]);

  useEffect(() => setOpen(false), [pathname]);

  if (q.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="font-mono text-sm text-muted-foreground">AUTHORIZING…</p>
      </div>
    );
  }
  if (!q.data) return null;

  return (
    <div className="relative flex min-h-screen">
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-border bg-card/95 backdrop-blur transition-transform duration-300 lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between p-4">
          <Logo />
          <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>
        <p className="px-4 pb-2 text-[10px] tracking-[0.3em] text-muted-foreground">CONTROL CENTER</p>
        <nav className="space-y-1 px-2 pb-6">
          {NAV.map((item) => {
            const active = item.to === "/admin" ? pathname === "/admin" : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`block rounded px-3 py-2 text-xs tracking-widest transition-colors ${
                  active
                    ? "neon-border bg-accent/40 text-primary"
                    : "text-muted-foreground hover:bg-accent/20 hover:text-primary"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto px-4 pb-6">
          <button
            className="text-xs tracking-widest text-muted-foreground uppercase hover:text-primary"
            onClick={async () => {
              await supabase.auth.signOut();
              navigate({ to: "/admin/login", replace: true });
            }}
          >
            Logout
          </button>
        </div>
      </aside>

      {open ? <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setOpen(false)} /> : null}

      <div className="min-w-0 flex-1">
        <header className="flex items-center gap-3 border-b border-border px-4 py-4">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5 text-primary" />
          </button>
          <h1 className="display text-lg tracking-widest neon-text">{title}</h1>
          <span className="ml-auto hidden text-xs text-muted-foreground sm:block">
            {q.data.profile?.display_name ?? q.data.profile?.email} · ADMIN
          </span>
        </header>
        <main className="p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
