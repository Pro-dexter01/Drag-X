import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { AdminShell } from "@/components/AdminShell";
import { Badge, NeonButton, Panel } from "@/components/dx";
import { adminMusicList, adminUpdateMusic, adminUploadMusic } from "@/lib/music.functions";

export const Route = createFileRoute("/admin/music")({
  head: () => ({ meta: [{ title: "Background Music — DRAG X" }, { name: "robots", content: "noindex" }] }),
  component: MusicPage,
});

const MAX_BYTES = 25_000_000;

function toBase64(buf: ArrayBuffer) {
  let binary = "";
  const bytes = new Uint8Array(buf);
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function MusicPage() {
  const qc = useQueryClient();
  const list = useServerFn(adminMusicList);
  const upload = useServerFn(adminUploadMusic);
  const update = useServerFn(adminUpdateMusic);
  const inputRef = useRef<HTMLInputElement>(null);
  const [volume, setVolume] = useState(28);

  const q = useQuery({ queryKey: ["admin-music"], queryFn: () => list({}) });
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["admin-music"] });
    qc.invalidateQueries({ queryKey: ["active-music"] });
  };

  const up = useMutation({
    mutationFn: (v: { filename: string; contentType: string; base64: string; volume: number }) => upload({ data: v }),
    onSuccess: () => {
      toast.success("Background music uploaded and activated.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Upload failed."),
  });

  const act = useMutation({
    mutationFn: (v: { id: string; action: "ACTIVATE" | "DEACTIVATE" | "DELETE" | "VOLUME"; volume?: number }) =>
      update({ data: v }),
    onSuccess: () => {
      toast.success("Background music updated.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Update failed."),
  });

  async function handleFile(file: File) {
    if (file.size > MAX_BYTES) {
      toast.error("Audio file is larger than 25 MB.");
      return;
    }
    const base64 = toBase64(await file.arrayBuffer());
    up.mutate({
      filename: file.name,
      contentType: file.type || "audio/mpeg",
      base64,
      volume: volume / 100,
    });
  }

  const active = q.data?.find((r) => r.is_active);

  return (
    <AdminShell title="BACKGROUND MUSIC">
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="display text-sm tracking-widest">UPLOAD AUDIO</h2>
          <p className="mt-2 text-xs text-muted-foreground">
            MP3, WAV, OGG or M4A. A new upload becomes the active background music across the whole platform and
            deactivates the previous track.
          </p>

          <div
            onClick={() => inputRef.current?.click()}
            className="mt-5 cursor-pointer rounded-lg border-2 border-dashed border-border p-10 text-center transition-colors hover:border-primary/60"
          >
            <p className="display text-sm tracking-widest neon-text">
              {up.isPending ? "UPLOADING…" : "CLICK TO SELECT AN AUDIO FILE"}
            </p>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept=".mp3,.wav,.ogg,.m4a,audio/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
              e.target.value = "";
            }}
          />

          <label className="mt-5 block">
            <span className="text-xs tracking-widest text-muted-foreground uppercase">Default volume — {volume}%</span>
            <input
              type="range"
              min={5}
              max={80}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--color-neon)]"
            />
          </label>
        </Panel>

        <Panel>
          <h2 className="display text-sm tracking-widest">CURRENT ACTIVE BACKGROUND MUSIC</h2>
          {active ? (
            <div className="mt-4 space-y-3">
              <p className="text-sm">
                🎵 <span className="text-primary">{active.file_name}</span>
              </p>
              <Badge>ACTIVE</Badge>
              <audio controls src={active.file_url} className="w-full" />
              <div className="flex flex-wrap gap-2">
                <NeonButton variant="outline" onClick={() => act.mutate({ id: active.id, action: "DEACTIVATE" })}>
                  Disable music
                </NeonButton>
                <NeonButton variant="ghost" onClick={() => act.mutate({ id: active.id, action: "DELETE" })}>
                  Remove
                </NeonButton>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              No active background music. Upload a file or activate one below.
            </p>
          )}
        </Panel>
      </div>

      <Panel className="mt-4">
        <h2 className="display text-sm tracking-widest">UPLOADED TRACKS</h2>
        <div className="mt-4 space-y-3">
          {(q.data ?? []).map((r) => (
            <div key={r.id} className="flex flex-wrap items-center gap-3 rounded border border-border p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">{r.file_name}</p>
                <p className="text-[11px] text-muted-foreground">
                  {new Date(r.uploaded_at).toLocaleString()} · {r.file_type}
                </p>
              </div>
              {r.is_active ? <Badge>ACTIVE</Badge> : <Badge tone="muted">INACTIVE</Badge>}
              <audio controls src={r.file_url} className="h-8 w-56 max-w-full" />
              {!r.is_active ? (
                <NeonButton variant="outline" onClick={() => act.mutate({ id: r.id, action: "ACTIVATE" })}>
                  Activate
                </NeonButton>
              ) : null}
              <NeonButton variant="ghost" onClick={() => act.mutate({ id: r.id, action: "DELETE" })}>
                Delete
              </NeonButton>
            </div>
          ))}
          {q.data && q.data.length === 0 ? (
            <p className="text-sm text-muted-foreground">No audio uploaded yet.</p>
          ) : null}
        </div>
      </Panel>
    </AdminShell>
  );
}
