import { createFileRoute } from "@tanstack/react-router";
import { Check, Copy, Search, Type } from "lucide-react";
import { useMemo, useState } from "react";
import { AppHeader } from "@/components/app-header";
import { Panel } from "@/components/dx";

export const Route = createFileRoute("/name-generator")({
  ssr: false,
  head: () => ({ meta: [{ title: "DRAG X — Stylish Name Editor" }, { name: "description", content: "Create Free Fire-ready stylish names with searchable formats, small caps and invisible spaces." }] }),
  component: NameGenerator,
});

const SMALL_CAPS: Record<string, string> = {
  a: "ᴀ", b: "ʙ", c: "ᴄ", d: "ᴅ", e: "ᴇ", f: "ꜰ", g: "ɢ", h: "ʜ", i: "ɪ", j: "ᴊ", k: "ᴋ", l: "ʟ", m: "ᴍ", n: "ɴ", o: "ᴏ", p: "ᴘ", q: "ǫ", r: "ʀ", s: "s", t: "ᴛ", u: "ᴜ", v: "ᴠ", w: "ᴡ", x: "x", y: "ʏ", z: "ᴢ",
};

const INVISIBLE_SPACE = "\u3164";

function smallCaps(value: string) {
  return [...value].map(char => SMALL_CAPS[char.toLowerCase()] ?? char).join("");
}

function cleanWords(value: string) {
  return value.trim().replace(/\s+/g, " ").replace(/[^A-Za-z0-9 ]/g, "");
}

function NameGenerator() {
  const [query, setQuery] = useState("");
  const base = useMemo(() => cleanWords(query).slice(0, 16), [query]);
  const words = base.split(" ").filter(Boolean);
  const compact = words.join("") || "DRAGX";
  const safeSpaceName = words.length > 1 ? words.join(INVISIBLE_SPACE) : `${compact.slice(0, Math.max(1, Math.floor(compact.length / 2)))}${INVISIBLE_SPACE}${compact.slice(Math.max(1, Math.floor(compact.length / 2)))}`;
  const variants = useMemo(() => [
    { label: "CLEAN", note: "Plain and safest", value: compact },
    { label: "SMALL CAPS", note: "Short capital-letter style", value: smallCaps(compact) },
    { label: "FF SPACE", note: "Invisible Free Fire space", value: safeSpaceName },
    { label: "FF SPACE · SMALL", note: "Small caps + invisible space", value: words.length > 1 ? words.map(smallCaps).join(INVISIBLE_SPACE) : smallCaps(safeSpaceName) },
    { label: "MINIMAL", note: "Simple symbols", value: `乂${compact}乂` },
    { label: "BRACKET", note: "Compact framed style", value: `『${compact}』` },
  ], [compact, safeSpaceName, words]);

  const filtered = variants.filter(item => `${item.label} ${item.note} ${item.value}`.toLowerCase().includes(query.trim().toLowerCase()) || query.trim() === "");
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard?.writeText(value);
      setCopied(label);
      window.setTimeout(() => setCopied(current => current === label ? null : current), 1200);
    } catch {
      setCopied(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <AppHeader />
      <main className="mx-auto max-w-4xl px-5 pb-20 pt-10 sm:px-8">
        <p className="text-[9px] font-bold tracking-[.3em] text-primary">IDENTITY LAB</p>
        <h1 className="display mt-3 text-4xl tracking-[-.03em] sm:text-6xl">STYLE YOUR <span className="neon-text">NAME.</span></h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-white/40">Type the name you want to use. DRAG X instantly builds different formats, including small-capital styles and invisible Free Fire spaces.</p>

        <Panel className="mt-8 border-white/10 p-5 sm:p-7">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
            <input
              value={query}
              onChange={event => setQuery(event.target.value)}
              maxLength={16}
              autoFocus
              spellCheck={false}
              placeholder="Search or type the name you want to use…"
              className="h-13 w-full rounded-2xl border border-white/10 bg-white/[.035] pl-11 pr-4 text-sm outline-none transition focus:border-primary/50 focus:bg-primary/[.025]"
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-[9px] font-bold tracking-[.14em] text-white/30">
            <span className="rounded-full border border-white/8 px-3 py-1.5">FREE FIRE SPACE</span>
            <span className="rounded-full border border-white/8 px-3 py-1.5">SMALL CAPS</span>
            <span className="rounded-full border border-white/8 px-3 py-1.5">ONE-TAP COPY</span>
          </div>

          <div className="mt-7 space-y-2">
            {filtered.map(item => (
              <div key={item.label} className="flex items-center gap-4 rounded-2xl border border-white/[.07] bg-white/[.018] p-4 transition hover:border-primary/25">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/[.06] text-primary"><Type className="h-4 w-4" /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[9px] font-black tracking-[.18em] text-primary">{item.label}</p>
                    <span className="text-[9px] text-white/25">{item.note}</span>
                  </div>
                  <p className="mt-2 break-all text-base font-semibold tracking-wide text-white">{item.value}</p>
                </div>
                <button type="button" onClick={() => void copy(item.value, item.label)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 text-white/45 transition hover:border-primary/40 hover:text-primary" aria-label={`Copy ${item.label} name`}>
                  {copied === item.label ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-2xl border border-primary/10 bg-primary/[.025] p-4 text-[10px] leading-5 text-white/35">
            <span className="font-bold text-primary">SPACE NOTE:</span> the FF SPACE formats use an invisible Unicode filler instead of a normal blank space, so the copied name can preserve spacing where Free Fire accepts it. Symbol support can vary by game update, so the CLEAN and SMALL CAPS formats are provided as simpler fallbacks.
          </div>
        </Panel>
      </main>
    </div>
  );
}
