import { normalizeDeviceKey, splitBrandModel } from "./dragx.server";

export type ParsedDevice = { normalized_key: string; brand: string | null; model: string | null; specs: Record<string, unknown> };

function fromRecord(rec: Record<string, unknown>): ParsedDevice | null {
  const lower: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) lower[k.trim().toLowerCase().replace(/\s+/g, "_")] = v;
  const nameRaw =
    (lower["device"] ?? lower["model"] ?? lower["name"] ?? lower["device_name"] ?? lower["phone"]) as
      | string
      | undefined;
  const brandRaw = lower["brand"] as string | undefined;
  const label = [brandRaw, nameRaw].filter(Boolean).join(" ").trim() || (nameRaw ?? "");
  if (!label) return null;
  const key = normalizeDeviceKey(label);
  if (!key) return null;
  const { brand, model } = splitBrandModel(key);
  return {
    normalized_key: key,
    brand: (brandRaw as string | undefined)?.toUpperCase() ?? brand,
    model: (nameRaw as string | undefined)?.toUpperCase() ?? model,
    specs: lower,
  };
}

function parseCsv(text: string): ParsedDevice[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) throw new Error("CSV needs a header row and at least one data row.");
  const delim = (lines[0]!.match(/;/g)?.length ?? 0) > (lines[0]!.match(/,/g)?.length ?? 0) ? ";" : ",";
  const headers = lines[0]!.split(delim).map((h) => h.replace(/^"|"$/g, "").trim());
  const out: ParsedDevice[] = [];
  for (const line of lines.slice(1)) {
    const cells = line.split(delim).map((c) => c.replace(/^"|"$/g, "").trim());
    const rec: Record<string, unknown> = {};
    headers.forEach((h, i) => (rec[h] = cells[i] ?? ""));
    const d = fromRecord(rec);
    if (d) out.push(d);
  }
  return out;
}

function parseJson(text: string): ParsedDevice[] {
  const data = JSON.parse(text) as unknown;
  const arr = Array.isArray(data)
    ? data
    : typeof data === "object" && data !== null && Array.isArray((data as { devices?: unknown }).devices)
      ? ((data as { devices: unknown[] }).devices)
      : [data];
  const out: ParsedDevice[] = [];
  for (const item of arr) {
    if (item && typeof item === "object") {
      const d = fromRecord(item as Record<string, unknown>);
      if (d) out.push(d);
    }
  }
  return out;
}

function parseTxt(text: string): ParsedDevice[] {
  // key=value pairs per line, first token before "|" is the device label.
  const out: ParsedDevice[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const [labelPart, ...rest] = line.split("|");
    const rec: Record<string, unknown> = { device: labelPart!.trim() };
    for (const pair of rest) {
      const [k, v] = pair.split("=");
      if (k && v) rec[k.trim()] = v.trim();
    }
    const d = fromRecord(rec);
    if (d) out.push(d);
  }
  return out;
}

function parseXml(text: string): ParsedDevice[] {
  const out: ParsedDevice[] = [];
  const blocks = text.match(/<device\b[\s\S]*?<\/device>/gi) ?? [];
  for (const block of blocks) {
    const rec: Record<string, unknown> = {};
    for (const m of block.matchAll(/<([a-zA-Z0-9_]+)>([^<]*)<\/\1>/g)) rec[m[1]!] = m[2]!.trim();
    const d = fromRecord(rec);
    if (d) out.push(d);
  }
  return out;
}

export function parseDeviceFile(filename: string, text: string): ParsedDevice[] {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  let devices: ParsedDevice[];
  switch (ext) {
    case "csv":
      devices = parseCsv(text);
      break;
    case "json":
      devices = parseJson(text);
      break;
    case "txt":
      devices = parseTxt(text);
      break;
    case "xml":
      devices = parseXml(text);
      break;
    case "xlsx":
    case "pptx":
      throw new Error(
        `${ext.toUpperCase()} is a binary package format and cannot be parsed reliably here. Export the sheet as CSV or JSON and upload that instead.`,
      );
    default:
      throw new Error(`Unsupported file type ".${ext}". Supported: CSV, JSON, TXT, XML.`);
  }
  if (devices.length === 0) {
    throw new Error(
      "No usable device rows found. Each row needs at least a device/model name, plus optional brand, ram, chipset, cpu, gpu, resolution, refresh_rate, touch_sampling columns.",
    );
  }
  return devices;
}
