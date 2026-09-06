import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { AdminShell } from "@/components/AdminShell";
import { NeonButton, Panel } from "@/components/dx";
import { adminUploadDeviceFile } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/files")({
  head: () => ({ meta: [{ title: "Device File Upload — DRAG X" }, { name: "robots", content: "noindex" }] }),
  component: FilesPage,
});

const MAX_BYTES = 6_000_000;

function FilesPage() {
  const qc = useQueryClient();
  const upload = useServerFn(adminUploadDeviceFile);
  const inputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [filename, setFilename] = useState<string | null>(null);

  const m = useMutation({
    mutationFn: (v: { filename: string; content: string }) => upload({ data: v }),
    onSuccess: (r) => {
      if (!r.ok) {
        toast.error(`PROCESSING FAILED — ${r.error}`);
        return;
      }
      const extra = [
        r.duplicates ? `${r.duplicates} duplicate(s) merged` : null,
        r.skipped ? `${r.skipped} invalid row(s) skipped` : null,
      ]
        .filter(Boolean)
        .join(" · ");
      toast.success(`PROCESSING COMPLETE — ${r.imported} device records imported.${extra ? ` ${extra}.` : ""}`);
      qc.invalidateQueries({ queryKey: ["admin-devices"] });
    },
    onError: (e) => {
      console.error("[device-upload]", e);
      toast.error(e instanceof Error && e.message ? e.message : "PROCESSING FAILED — the server could not process this file.");
    },
  });

  async function handleFile(file: File) {
    if (file.size > MAX_BYTES) {
      toast.error("PROCESSING FAILED — file is larger than 6 MB. Split it into smaller files.");
      return;
    }
    const content = await file.text();
    setFilename(file.name);
    m.mutate({ filename: file.name, content });
  }


  return (
    <AdminShell title="DEVICE DATA UPLOAD">
      <Panel>
        <h2 className="display text-sm tracking-widest">UPLOAD DEVICE FILE</h2>
        <p className="mt-2 text-xs text-muted-foreground">
          Supported formats: CSV, JSON, TXT, XML. Parsed devices are normalized and stored as verified hardware data used by the
          calibration engine.
        </p>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            const f = e.dataTransfer.files?.[0];
            if (f) void handleFile(f);
          }}
          onClick={() => inputRef.current?.click()}
          className={`mt-5 cursor-pointer rounded-lg border-2 border-dashed p-10 text-center transition-colors ${
            drag ? "border-primary bg-accent/20" : "border-border hover:border-primary/60"
          }`}
        >
          <p className="display text-sm tracking-widest neon-text">
            {m.isPending ? "PROCESSING…" : "DROP FILE HERE OR CLICK TO BROWSE"}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">{filename ?? "No file selected"}</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.json,.txt,.xml"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
            e.target.value = "";
          }}
        />

        {m.data ? (
          <div className="mt-5 rounded border border-border p-3">
            {m.data.ok ? (
              <p className="text-sm text-primary">
                PROCESSING COMPLETE — {m.data.imported} records imported
                {m.data.duplicates ? ` · ${m.data.duplicates} duplicate(s) merged` : ""}
                {m.data.skipped ? ` · ${m.data.skipped} invalid row(s) skipped` : ""}
              </p>
            ) : (
              <p className="text-sm text-destructive">PROCESSING FAILED — {m.data.error}</p>
            )}
            <ul className="mt-2 space-y-1 font-mono text-[11px] text-muted-foreground">
              {m.data.sample.map((s) => (
                <li key={s.key}>
                  {s.key} — {s.brand ?? "?"} {s.model ?? ""}
                </li>
              ))}
            </ul>
          </div>
        ) : null}


        <div className="mt-5 flex gap-3">
          <NeonButton variant="outline" onClick={() => inputRef.current?.click()} disabled={m.isPending}>
            Choose File
          </NeonButton>
        </div>
      </Panel>
    </AdminShell>
  );
}
