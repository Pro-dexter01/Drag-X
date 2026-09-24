import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronRight,
  Command,
  Home,
  Link2,
  LogOut,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Smartphone,
  Terminal,
  Unplug,
  Users,
} from "lucide-react";
import { Panel } from "@/components/dx";

export const Route = createFileRoute("/whatsapp")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "DRAG X WhatsApp Bot" },
      { name: "description", content: "Connect your WhatsApp to the DRAG X bot with QR code or phone pairing." },
    ],
  }),
  component: WhatsAppPage,
});

const BOT_URL = (import.meta.env.VITE_WHATSAPP_BOT_URL || "").replace(/\/$/, "");

type Connection = {
  state: string;
  connectedNumber?: string | null;
  qr?: string | null;
  pairingCode?: string | null;
};

const commands = [
  ["menu", "Show every available DRAG X command"],
  ["sensitivity", "Start the sensitivity questionnaire"],
  ["audio <name>", "Find and play an audio from the configured library"],
  ["save", "Reply to normal media to save/re-send it; view-once is not bypassed"],
  ["plans", "View DRAG X premium information"],
  ["status", "Check connection and access status"],
  ["profile", "View your linked DRAG X profile"],
  ["history", "View recent generations"],
  ["id", "Show your WhatsApp ID"],
  ["groupinfo", "Show the current WhatsApp group information"],
  ["admins", "List the current group's admins"],
  ["ping", "Check whether the bot is online"],
  ["time", "Show the bot server time"],
  ["about", "Learn what DRAG X Bot can do"],
  ["rules", "View the bot safety rules"],
  ["website", "Open the DRAG X website"],
  ["support", "Get DRAG X support information"],
];

function WhatsAppPage() {
  const [entered, setEntered] = useState(false);

  if (!entered) {
    return (
      <div className="min-h-screen bg-[#050505] text-white">
        <main className="mx-auto flex min-h-screen max-w-6xl items-center px-5 py-16 sm:px-8">
          <section className="grid w-full items-center gap-12 lg:grid-cols-[1.1fr_.9fr]">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[.06] px-4 py-2 text-[10px] font-black tracking-[.24em] text-primary">
                <MessageCircle className="h-3.5 w-3.5" /> DRAG X WHATSAPP
              </div>
              <h1 className="mt-7 text-5xl font-black tracking-[-.04em] sm:text-7xl">
                DRAG X,
                <br />
                <span className="text-primary">INSIDE WHATSAPP.</span>
              </h1>
              <p className="mt-6 max-w-2xl text-sm leading-7 text-white/45 sm:text-base">
                Use DRAG X directly from WhatsApp. Connect your own account, request sensitivity settings,
                check your DRAG X access, and manage your bot connection from one workspace.
              </p>
              <button
                type="button"
                onClick={() => setEntered(true)}
                className="mt-8 inline-flex h-12 items-center gap-3 rounded-xl bg-primary px-7 text-xs font-black tracking-[.18em] text-black transition hover:brightness-110 active:translate-y-px"
              >
                CONTINUE <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <Panel className="border-white/10 p-6 sm:p-8">
              <div className="grid gap-3">
                {[
                  [Bot, "DIRECT BOT COMMANDS", "Use DRAG X from WhatsApp without opening the website."],
                  [ShieldCheck, "NARROW BOT BEHAVIOR", "No automatic group joining, group broadcasting, or promotional spam."],
                  [Smartphone, "QR OR PHONE CODE", "Link with a QR code or WhatsApp phone-number pairing flow."],
                ].map(([Icon, title, body]) => (
                  <div key={title as string} className="rounded-2xl border border-white/8 bg-white/[.02] p-5">
                    <Icon className="h-5 w-5 text-primary" />
                    <h2 className="mt-4 text-sm font-black tracking-wide">{title as string}</h2>
                    <p className="mt-2 text-xs leading-5 text-white/35">{body as string}</p>
                  </div>
                ))}
              </div>
            </Panel>
          </section>
        </main>
      </div>
    );
  }

  return <WhatsAppDashboard onExit={() => setEntered(false)} />;
}

function WhatsAppDashboard({ onExit }: { onExit: () => void }) {
  const [section, setSection] = useState<"overview" | "connect" | "commands" | "safety">("overview");
  const [phone, setPhone] = useState("");
  const [method, setMethod] = useState<"qr" | "pairing">("qr");
  const [connection, setConnection] = useState<Connection>({ state: "checking" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function refresh() {
    if (!BOT_URL) {
      setConnection({ state: "not_configured" });
      return;
    }
    try {
      const response = await fetch(`${BOT_URL}/connection`);
      if (!response.ok) throw new Error("Bot service unavailable");
      setConnection(await response.json());
      setError("");
    } catch {
      setConnection({ state: "offline" });
    }
  }

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 4000);
    return () => window.clearInterval(timer);
  }, []);

  async function selectQr() {
    setMethod("qr");
    setBusy(true);
    setError("");
    try {
      if (!BOT_URL) throw new Error("WhatsApp bot service is not configured yet.");
      const response = await fetch(BOT_URL + "/qr", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to select QR mode.");
      setConnection(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to select QR mode.");
    } finally {
      setBusy(false);
    }
  }

  async function requestPairingCode() {
    setMethod("pairing");
    setBusy(true);
    setError("");
    try {
      if (!BOT_URL) throw new Error("WhatsApp bot service is not configured yet.");
      const response = await fetch(`${BOT_URL}/pairing-code`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to create pairing code.");
      setConnection(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to connect.");
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    if (!BOT_URL) return;
    setBusy(true);
    try {
      await fetch(`${BOT_URL}/disconnect`, { method: "POST" });
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  const connected = connection.state === "connected";
  const nav = [
    [Home, "overview", "Overview"],
    [Link2, "connect", "WhatsApp Connection"],
    [Command, "commands", "Bot Commands"],
    [ShieldCheck, "safety", "Safety & Rules"],
  ] as const;

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 border-r border-white/8 bg-[#070707] lg:flex lg:flex-col">
          <div className="flex h-20 items-center gap-3 border-b border-white/8 px-6">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-black">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-black tracking-[.14em]">DRAG X</div>
              <div className="text-[9px] font-bold tracking-[.18em] text-white/30">WHATSAPP BOT</div>
            </div>
          </div>

          <div className="px-4 py-5">
            <p className="px-3 text-[9px] font-black tracking-[.22em] text-white/25">WORKSPACE</p>
            <nav className="mt-3 space-y-1">
              {nav.map(([Icon, id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSection(id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-xs font-bold transition ${
                    section === id ? "bg-primary/[.08] text-primary" : "text-white/40 hover:bg-white/[.03] hover:text-white/70"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </nav>
          </div>

          <div className="mt-auto border-t border-white/8 p-4">
            <button type="button" onClick={onExit} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-xs font-bold text-white/35 transition hover:bg-white/[.03] hover:text-white/70">
              <LogOut className="h-4 w-4" /> Back to landing
            </button>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="flex min-h-20 items-center justify-between border-b border-white/8 bg-[#060606]/95 px-5 backdrop-blur sm:px-8">
            <div>
              <div className="flex items-center gap-2 text-[9px] font-bold tracking-[.18em] text-white/25">
                DRAG X <ChevronRight className="h-3 w-3" /> WHATSAPP BOT
              </div>
              <h1 className="mt-1 text-lg font-black tracking-wide">
                {section === "overview" ? "Overview" : section === "connect" ? "WhatsApp Connection" : section === "commands" ? "Bot Commands" : "Safety & Rules"}
              </h1>
            </div>
            <div className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-[9px] font-black tracking-widest ${
              connected ? "border-primary/20 bg-primary/[.06] text-primary" : "border-white/8 bg-white/[.02] text-white/30"
            }`}>
              <span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-primary" : "bg-white/25"}`} />
              {connected ? "CONNECTED" : connection.state.toUpperCase()}
            </div>
          </header>

          <main className="p-5 sm:p-8">
            {section === "overview" && (
              <div className="mx-auto max-w-6xl space-y-6">
                <div className="grid gap-4 md:grid-cols-3">
                  <StatCard icon={Link2} label="Connection" value={connected ? "Connected" : "Not connected"} />
                  <StatCard icon={Terminal} label="Commands" value={String(commands.length)} />
                  <StatCard icon={Users} label="Groups" value="No auto-join" />
                </div>
                <div className="grid gap-6 xl:grid-cols-[1.35fr_.65fr]">
                  <Panel className="border-white/8 p-6 sm:p-7">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-[9px] font-black tracking-[.22em] text-primary">DRAG X BOT</p>
                        <h2 className="mt-2 text-2xl font-black">WhatsApp Workspace</h2>
                        <p className="mt-2 max-w-xl text-sm leading-6 text-white/40">
                          Connect your account and use the DRAG X command system from WhatsApp.
                        </p>
                      </div>
                      <MessageCircle className="hidden h-8 w-8 text-primary sm:block" />
                    </div>
                    <button type="button" onClick={() => setSection("connect")} className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-xs font-black tracking-widest text-black transition hover:brightness-110">
                      {connected ? "VIEW CONNECTION" : "CONNECT WHATSAPP"} <ChevronRight className="h-4 w-4" />
                    </button>
                  </Panel>
                  <Panel className="border-white/8 p-6">
                    <p className="text-[9px] font-black tracking-[.22em] text-white/25">QUICK COMMANDS</p>
                    <div className="mt-4 space-y-2">
                      {commands.slice(0, 4).map(([cmd, desc]) => (
                        <div key={cmd} className="flex items-center justify-between gap-3 rounded-xl border border-white/7 bg-white/[.02] px-3 py-3">
                          <span className="font-mono text-xs text-primary">{cmd}</span>
                          <span className="text-right text-[10px] text-white/30">{desc}</span>
                        </div>
                      ))}
                    </div>
                  </Panel>
                </div>
              </div>
            )}

            {section === "connect" && (
              <div className="mx-auto max-w-6xl space-y-6">
                <div className="grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
                  <Panel className="border-white/8 p-6 sm:p-8">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-[9px] font-black tracking-[.22em] text-white/25">CONNECTION</p>
                        <h2 className="mt-2 text-2xl font-black">Link WhatsApp</h2>
                      </div>
                      <div className="text-[9px] font-black tracking-widest text-white/30">{connected ? "ACTIVE" : "WAITING"}</div>
                    </div>

                    {connected ? (
                      <div className="mt-7">
                        <div className="rounded-2xl border border-primary/20 bg-primary/[.05] p-7 text-center">
                          <CheckCircle2 className="mx-auto h-10 w-10 text-primary" />
                          <p className="mt-4 text-[9px] font-black tracking-widest text-white/35">LINKED NUMBER</p>
                          <p className="mt-2 text-2xl font-black">{connection.connectedNumber || "WhatsApp"}</p>
                        </div>
                        <button type="button" disabled={busy} onClick={() => void disconnect()} className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-red-400/20 bg-red-400/[.04] text-xs font-bold tracking-widest text-red-300 transition hover:bg-red-400/10 disabled:opacity-40">
                          <Unplug className="h-4 w-4" /> DISCONNECT
                        </button>
                      </div>
                    ) : (
                      <div className="mt-7 grid gap-4 md:grid-cols-2">
                        <div className="rounded-2xl border border-white/8 bg-white/[.02] p-5">
                          <QrCode className="h-5 w-5 text-primary" />
                          <h3 className="mt-4 font-bold">QR CODE</h3>
                          <p className="mt-2 text-xs leading-5 text-white/35">WhatsApp → Linked devices → Link a device.</p>
                          {method === "qr" && connection.qr ? (
                            <img src={connection.qr} alt="DRAG X WhatsApp pairing QR code" className="mx-auto mt-5 h-48 w-48 rounded-xl bg-white p-2" />
                          ) : (
                            <div className="mt-5 flex h-48 items-center justify-center rounded-xl border border-dashed border-white/10 text-center text-xs text-white/25">{method === "qr" ? "Waiting for QR…" : "QR is disabled while Phone Code is selected."}</div>
                          )}
                        </div>

                        <div className="rounded-2xl border border-white/8 bg-white/[.02] p-5">
                          <Link2 className="h-5 w-5 text-primary" />
                          <h3 className="mt-4 font-bold">PHONE CODE</h3>
                          <p className="mt-2 text-xs leading-5 text-white/35">Enter your number with country code.</p>
                          <button type="button" disabled={busy || method === "pairing"} onClick={() => setMethod("pairing")} className="mt-4 h-10 w-full rounded-xl border border-white/10 text-[10px] font-black tracking-widest text-white/50 transition hover:border-primary/30 hover:text-primary disabled:cursor-default disabled:opacity-40">USE PHONE CODE</button>
                          <label className="mt-5 block text-[9px] font-black tracking-widest text-white/30">WHATSAPP NUMBER</label>
                          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="2348012345678" inputMode="numeric" className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3 text-sm outline-none focus:border-primary/50" />
                          <button type="button" disabled={busy || phone.length < 8 || method !== "pairing"} onClick={() => void requestPairingCode()} className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-xs font-black tracking-widest text-black transition hover:brightness-110 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40">
                            <Smartphone className="h-4 w-4" /> GET LINK CODE
                          </button>
                          {method === "pairing" && connection.pairingCode && (
                            <div className="mt-5 rounded-xl border border-primary/20 bg-primary/[.06] p-4 text-center">
                              <p className="text-[9px] font-black tracking-widest text-primary">PAIRING CODE</p>
                              <p className="mt-2 font-mono text-2xl font-black tracking-[.2em]">{connection.pairingCode}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                    {error && <p className="mt-4 rounded-xl border border-red-400/20 bg-red-400/[.04] p-3 text-xs text-red-300">{error}</p>}
                  </Panel>

                  <Panel className="border-white/8 p-6">
                    <ShieldCheck className="h-5 w-5 text-primary" />
                    <h3 className="mt-4 text-sm font-black">CONNECTION POLICY</h3>
                    <p className="mt-2 text-xs leading-6 text-white/35">DRAG X only uses the linked account for supported bot interactions.</p>
                    <div className="mt-5 space-y-2">
                      {["No group broadcasting", "No automatic spam", "No automatic group joining", "Only supported commands"].map((item) => (
                        <div key={item} className="flex items-center gap-2 text-xs text-white/50"><CheckCircle2 className="h-3.5 w-3.5 text-primary" />{item}</div>
                      ))}
                    </div>
                    <div className="mt-5 flex items-start gap-2 rounded-xl border border-amber-400/15 bg-amber-400/[.04] p-3 text-xs leading-5 text-amber-200/70">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      WhatsApp can still restrict accounts using unofficial clients. DRAG X does not guarantee that an account will never be restricted.
                    </div>
                  </Panel>
                </div>
              </div>
            )}

            {section === "commands" && (
              <div className="mx-auto max-w-5xl">
                <Panel className="border-white/8 p-6 sm:p-8">
                  <div className="flex items-center gap-3">
                    <Terminal className="h-5 w-5 text-primary" />
                    <div>
                      <p className="text-[9px] font-black tracking-[.22em] text-primary">COMMAND CENTER</p>
                      <h2 className="mt-1 text-2xl font-black">DRAG X Commands</h2>
                    </div>
                  </div>
                  <div className="mt-7 grid gap-3 md:grid-cols-2">
                    {commands.map(([cmd, desc]) => (
                      <div key={cmd} className="rounded-2xl border border-white/8 bg-white/[.02] p-5">
                        <span className="font-mono text-sm font-bold text-primary">{cmd}</span>
                        <p className="mt-2 text-xs leading-5 text-white/35">{desc}</p>
                      </div>
                    ))}
                  </div>
                </Panel>
              </div>
            )}

            {section === "safety" && (
              <div className="mx-auto max-w-5xl">
                <Panel className="border-white/8 p-6 sm:p-8">
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="h-5 w-5 text-primary" />
                    <div>
                      <p className="text-[9px] font-black tracking-[.22em] text-primary">SAFETY</p>
                      <h2 className="mt-1 text-2xl font-black">How DRAG X behaves</h2>
                    </div>
                  </div>
                  <div className="mt-7 grid gap-3 md:grid-cols-2">
                    {[
                      ["Direct commands only", "The bot responds to supported user-initiated commands."],
                      ["No group broadcasting", "The bot does not broadcast promotional messages to groups."],
                      ["No automatic group joining", "The bot does not automatically join WhatsApp groups."],
                      ["No guaranteed platform safety", "WhatsApp can restrict unofficial clients even when the bot itself is narrow."],
                    ].map(([title, body]) => (
                      <div key={title} className="rounded-2xl border border-white/8 bg-white/[.02] p-5">
                        <h3 className="text-sm font-black">{title}</h3>
                        <p className="mt-2 text-xs leading-6 text-white/35">{body}</p>
                      </div>
                    ))}
                  </div>
                </Panel>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: typeof Link2; label: string; value: string }) {
  return (
    <Panel className="border-white/8 p-5">
      <div className="flex items-center justify-between">
        <span className="text-[9px] font-black tracking-[.2em] text-white/25">{label}</span>
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <p className="mt-4 text-xl font-black tracking-tight">{value}</p>
    </Panel>
  );
}
