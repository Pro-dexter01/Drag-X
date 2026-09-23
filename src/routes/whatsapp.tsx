import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Link2, MessageCircle, QrCode, ShieldCheck, Smartphone, Unplug } from "lucide-react";
import { AppHeader } from "@/components/app-header";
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

function WhatsAppPage() {
  const [phone, setPhone] = useState("");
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

  async function requestPairingCode() {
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

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-8">
        <section className="grid gap-8 lg:grid-cols-[1.15fr_.85fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[.06] px-4 py-2 text-[10px] font-bold tracking-[.22em] text-primary">
              <MessageCircle className="h-3.5 w-3.5" /> DRAG X WHATSAPP
            </div>
            <h1 className="mt-6 text-4xl font-black tracking-tight sm:text-6xl">YOUR CALIBRATION<br /><span className="text-primary">IN WHATSAPP.</span></h1>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-white/45 sm:text-base">
              Link your own WhatsApp account to DRAG X and use commands like <span className="font-mono text-white/70">?sensitivity</span> without leaving WhatsApp.
            </p>

            <Panel className="mt-8 border-white/10 p-6">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><ShieldCheck className="h-5 w-5" /></div>
                <div>
                  <h2 className="font-bold tracking-wide">DRAG X SAFETY NOTICE</h2>
                  <p className="mt-2 text-sm leading-6 text-white/45">Your account is connected only for DRAG X bot interactions. We do not design the bot to broadcast messages, spam contacts, automatically message groups, or join groups.</p>
                  <div className="mt-4 grid gap-2 text-xs text-white/55 sm:grid-cols-2">
                    {["No group broadcasting", "No automatic spam", "No automatic group joining", "Only supported bot commands"].map(item => <div key={item} className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-primary" />{item}</div>)}
                  </div>
                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/15 bg-amber-400/[.04] p-3 text-xs leading-5 text-amber-200/70"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />No service can guarantee WhatsApp will never restrict an account. DRAG X minimizes risk by keeping bot behavior narrow and user-initiated.</div>
                </div>
              </div>
            </Panel>
          </div>

          <Panel className="border-white/10 p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[9px] font-bold tracking-[.22em] text-white/35">CONNECTION</p>
                <h2 className="mt-2 text-xl font-black tracking-wide">WhatsApp Link</h2>
              </div>
              <div className={`rounded-full px-3 py-1 text-[9px] font-bold tracking-widest ${connected ? "bg-primary/10 text-primary" : "bg-white/[.05] text-white/35"}`}>{connected ? "CONNECTED" : connection.state.toUpperCase()}</div>
            </div>

            {connected ? (
              <div className="mt-8">
                <div className="rounded-2xl border border-primary/20 bg-primary/[.05] p-6 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-primary" />
                  <p className="mt-4 text-xs font-bold tracking-widest text-white/45">LINKED NUMBER</p>
                  <p className="mt-2 text-2xl font-black tracking-tight">{connection.connectedNumber || "WhatsApp"}</p>
                </div>
                <button type="button" disabled={busy} onClick={() => void disconnect()} className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-red-400/20 bg-red-400/[.04] text-xs font-bold tracking-widest text-red-300 transition hover:bg-red-400/10 disabled:opacity-40"><Unplug className="h-4 w-4" /> DISCONNECT</button>
              </div>
            ) : (
              <>
                <div className="mt-7 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 bg-white/[.02] p-5">
                    <QrCode className="h-5 w-5 text-primary" />
                    <h3 className="mt-4 font-bold">QR CODE</h3>
                    <p className="mt-2 text-xs leading-5 text-white/35">Open WhatsApp → Linked devices → Link a device and scan the code.</p>
                    {connection.qr ? <img src={connection.qr} alt="DRAG X WhatsApp pairing QR code" className="mx-auto mt-5 h-52 w-52 rounded-xl bg-white p-2" /> : <div className="mt-5 flex h-52 items-center justify-center rounded-xl border border-dashed border-white/10 text-xs text-white/25">Waiting for QR…</div>}
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[.02] p-5">
                    <Link2 className="h-5 w-5 text-primary" />
                    <h3 className="mt-4 font-bold">PHONE CODE</h3>
                    <p className="mt-2 text-xs leading-5 text-white/35">Enter your WhatsApp number with country code, then use the pairing code in WhatsApp.</p>
                    <label className="mt-5 block text-[9px] font-bold tracking-widest text-white/35">WHATSAPP NUMBER</label>
                    <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="2348012345678" inputMode="numeric" className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3 text-sm outline-none focus:border-primary/50" />
                    <button type="button" disabled={busy || phone.length < 8} onClick={() => void requestPairingCode()} className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-xs font-black tracking-widest text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"><Smartphone className="h-4 w-4" /> GET LINK CODE</button>
                    {connection.pairingCode && <div className="mt-5 rounded-xl border border-primary/20 bg-primary/[.06] p-4 text-center"><p className="text-[9px] font-bold tracking-widest text-primary">PAIRING CODE</p><p className="mt-2 font-mono text-2xl font-black tracking-[.2em]">{connection.pairingCode}</p></div>}
                  </div>
                </div>
                {error && <p className="mt-4 rounded-xl border border-red-400/20 bg-red-400/[.04] p-3 text-xs text-red-300">{error}</p>}
              </>
            )}

            <div className="mt-6 rounded-xl border border-white/8 bg-white/[.02] p-4 text-xs leading-5 text-white/35">
              After linking, message the bot <span className="font-mono text-white/60">?help</span> to see available commands. Premium-only actions are checked against your DRAG X account before generation.
            </div>
          </Panel>
        </section>
      </main>
    </div>
  );
}
