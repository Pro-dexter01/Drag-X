import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ title: "NEXUS V LAB — Terms" }] }),
  component: Terms,
});

function Terms() {
  return <PolicyPage title="Terms of Use" intro="These terms apply to NEXUS V LAB, a browser-based video editing and processing service shared with the DRAG X ecosystem.">
    <h2>1. Service</h2><p>NEXUS V LAB provides browser-based video editing, effects, enhancement, denoise, sharpening, upscaling, frame interpolation, encoding and export tools. Features may change as the service develops.</p>
    <h2>2. Local files and projects</h2><p>Imported video files and saved projects are designed to remain on the device in the browser's local storage. NEXUS V LAB does not need to upload your source video to its servers for normal local processing. Browser storage is subject to the browser and device's storage limits and may be cleared by the user, browser, private browsing mode, storage pressure, or browser settings.</p>
    <h2>3. Upload limit</h2><p>The maximum source video size accepted by NEXUS V LAB is <strong>650 MB per file</strong>. Files above this limit are rejected before processing.</p>
    <h2>4. User responsibility</h2><p>You are responsible for having the rights and permissions required for every video, audio track, image, font, logo, or other material you import or export. Do not use NEXUS V LAB to process unlawful or infringing material.</p>
    <h2>5. Processing results</h2><p>Video processing can be hardware-intensive. Export results depend on the source material, browser, available memory, device performance, codecs, and selected settings. NEXUS V LAB does not guarantee identical results across devices.</p>
    <h2>6. Third-party technologies</h2><p>NEXUS V LAB may use open-source browser technologies and codecs, including FFmpeg/WebAssembly-based processing. Their respective licenses and notices remain applicable.</p>
    <h2>7. Availability</h2><p>The service may be temporarily unavailable, changed, restricted, or discontinued. Local projects are not a substitute for a separate backup of important files.</p>
    <h2>8. Relationship with DRAG X</h2><p>NEXUS V LAB is a separate product identity. It may share infrastructure, links, administration, or a codebase with DRAG X, but its video-editing functionality and policies are presented under the NEXUS V LAB name.</p>
  </PolicyPage>;
}

function PolicyPage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) { return <main className="min-h-screen bg-black px-5 py-12 text-white"><div className="mx-auto max-w-3xl"><Link to="/" className="text-[10px] font-bold tracking-[.25em] text-cyan-300">NEXUS V LAB</Link><h1 className="mt-8 text-4xl font-semibold">{title}</h1><p className="mt-4 leading-7 text-white/55">{intro}</p><article className="mt-10 space-y-7 text-sm leading-7 text-white/60">{children}</article><div className="mt-12 flex gap-5 text-xs text-cyan-300"><Link to="/privacy">Privacy</Link><Link to="/cookies">Cookies & Local Storage</Link><Link to="/terms">Terms</Link></div></div></main>; }
