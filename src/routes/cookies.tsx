import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/cookies")({
  head: () => ({ meta: [{ title: "NEXUS V LAB — Cookies & Local Storage" }] }),
  component: Cookies,
});

function Cookies() {
  return <PolicyPage title="Cookies & Local Storage" intro="NEXUS V LAB uses browser storage to remember limited state and keep projects on your device. Large video files are not stored inside cookies.">
    <h2>1. Cookies</h2><p>Cookies may be used for essential site state, preferences, security, consent, or access-related functionality. Cookies are small and are not intended to contain video files or project binaries.</p>
    <h2>2. Local project storage</h2><p>Video files and projects use browser-local storage such as IndexedDB. This allows substantially more data than cookies and keeps the media associated with your device and browser profile.</p>
    <h2>3. Storage is not permanent backup</h2><p>Browser storage can be cleared manually and may be affected by private browsing, browser settings, device storage pressure, or browser-specific eviction rules. Keep your own backup of important media.</p>
    <h2>4. 650 MB file limit</h2><p>NEXUS V LAB accepts source video files up to <strong>650 MB</strong> per file. The limit exists separately from the amount of local storage your browser can provide.</p>
    <h2>5. Consent</h2><p>Where consent is required, NEXUS V LAB can record your cookie/privacy choice in a small browser value. Changing or clearing browser site data can remove that choice.</p>
    <h2>6. Cross-site storage</h2><p>NEXUS V LAB and DRAG X are separate product identities. Browser storage is scoped by website origin, so a project saved by NEXUS V LAB is not automatically available to DRAG X merely because the products share infrastructure or a codebase.</p>
  </PolicyPage>;
}

function PolicyPage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) { return <main className="min-h-screen bg-black px-5 py-12 text-white"><div className="mx-auto max-w-3xl"><Link to="/" className="text-[10px] font-bold tracking-[.25em] text-cyan-300">NEXUS V LAB</Link><h1 className="mt-8 text-4xl font-semibold">{title}</h1><p className="mt-4 leading-7 text-white/55">{intro}</p><article className="mt-10 space-y-7 text-sm leading-7 text-white/60">{children}</article><div className="mt-12 flex gap-5 text-xs text-cyan-300"><Link to="/privacy">Privacy</Link><Link to="/cookies">Cookies & Local Storage</Link><Link to="/terms">Terms</Link></div></div></main>; }
