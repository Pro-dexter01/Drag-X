import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "NEXUS V LAB — Privacy" }] }),
  component: Privacy,
});

function Privacy() {
  return <PolicyPage title="Privacy Policy" intro="NEXUS V LAB is designed around local-first video processing. This page explains what the browser stores and what may be handled by shared infrastructure.">
    <h2>1. Local-first video processing</h2><p>Source videos imported into the editor are processed in the browser where supported. Files and projects saved by the editor are stored locally for the NEXUS V LAB origin rather than being treated as an automatic cloud upload.</p>
    <h2>2. What may be stored locally</h2><p>Your browser may store project metadata, project files, processing preferences, recent settings, and consent state. Large files use browser storage technologies such as IndexedDB rather than cookies.</p>
    <h2>3. Service and access data</h2><p>Where shared DRAG X infrastructure is used for access control, authentication, configuration, premium status, or administration, the minimum information required for those functions may be handled by that infrastructure.</p>
    <h2>4. No sale of project files</h2><p>NEXUS V LAB does not sell your locally stored project files. Locally stored source media is not automatically uploaded merely because you imported it into the editor.</p>
    <h2>5. Browser limitations</h2><p>Local browser storage is controlled by the browser and operating system. Users should keep independent backups of important source media and exported projects.</p>
    <h2>6. Third-party services</h2><p>External services may be used for site delivery, configuration, authentication, payments, or public video content where enabled. Their own privacy terms may also apply.</p>
    <h2>7. Policy changes</h2><p>This policy may be updated when NEXUS V LAB adds features or changes how data is handled. The current version published on this page applies when you use the service.</p>
  </PolicyPage>;
}

function PolicyPage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) { return <main className="min-h-screen bg-black px-5 py-12 text-white"><div className="mx-auto max-w-3xl"><Link to="/" className="text-[10px] font-bold tracking-[.25em] text-cyan-300">NEXUS V LAB</Link><h1 className="mt-8 text-4xl font-semibold">{title}</h1><p className="mt-4 leading-7 text-white/55">{intro}</p><article className="mt-10 space-y-7 text-sm leading-7 text-white/60">{children}</article><div className="mt-12 flex gap-5 text-xs text-cyan-300"><Link to="/privacy">Privacy</Link><Link to="/cookies">Cookies & Local Storage</Link><Link to="/terms">Terms</Link></div></div></main>; }
