import { normalizeDeviceKey, splitBrandModel } from "./dragx.server";

export type ParsedDevice = { normalized_key: string; brand: string | null; model: string | null; specs: Record<string, unknown> };
export type ParseResult = { devices: ParsedDevice[]; invalid: number };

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
  const key = normalizeDeviceKey(String(label));
  if (!key) return null;
  const { brand, model } = splitBrandModel(key);
  return {
    normalized_key: key,
    brand: brandRaw ? String(brandRaw).toUpperCase() : brand,
    model: nameRaw ? String(nameRaw).toUpperCase() : model,
    specs: lower,
  };
}

/** RFC4180-ish row splitter: handles quoted fields containing the delimiter, newlines and "" escapes. */
function splitCsvRows(text: string, delim: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else inQuotes = false;
      } else cell += c;
      continue;
    }
    if (c === '"') inQuotes = true;
    else if (c === delim) {
      row.push(cell.trim());
      cell = "";
    } else if (c === "\n") {
      row.push(cell.trim());
      cell = "";
      if (row.some((v) => v !== "")) rows.push(row);
      row = [];
    } else if (c !== "\r") cell += c;
  }
  row.push(cell.trim());
  if (row.some((v) => v !== "")) rows.push(row);
  return rows;
}

function parseCsv(text: string): ParseResult {
  const clean = text.replace(/^\uFEFF/, "");
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? "";
  const counts: Record<string, number> = {
    ",": (firstLine.match(/,/g) ?? []).length,
    ";": (firstLine.match(/;/g) ?? []).length,
    "\t": (firstLine.match(/\t/g) ?? []).length,
  };
  const delim = (Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? ",") as string;
  const rows = splitCsvRows(clean, delim);
  if (rows.length < 2) throw new Error("CSV needs a header row and at least one data row.");
  const headers = rows[0]!.map((h) => h.trim());
  const devices: ParsedDevice[] = [];
  let invalid = 0;
  for (const cells of rows.slice(1)) {
    const rec: Record<string, unknown> = {};
    headers.forEach((h, i) => (rec[h] = cells[i] ?? ""));
    const d = fromRecord(rec);
    if (d) devices.push(d);
    else invalid++;
  }
  return { devices, invalid };
}

function parseJson(text: string): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(text) as unknown;
  } catch (e) {
    throw new Error(`Invalid JSON: ${e instanceof Error ? e.message : "could not parse file"}`);
  }
  const arr = Array.isArray(data)
    ? data
    : typeof data === "object" && data !== null && Array.isArray((data as { devices?: unknown }).devices)
      ? ((data as { devices: unknown[] }).devices)
      : [data];
  const devices: ParsedDevice[] = [];
  let invalid = 0;
  for (const item of arr) {
    if (item && typeof item === "object") {
      const d = fromRecord(item as Record<string, unknown>);
      if (d) devices.push(d);
      else invalid++;
    } else invalid++;
  }
  return { devices, invalid };
}

function parseTxt(text: string): ParseResult {
  // key=value pairs per line, first token before "|" is the device label.
  const devices: ParsedDevice[] = [];
  let invalid = 0;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const [labelPart, ...rest] = line.split("|");
    const rec: Record<string, unknown> = { device: labelPart!.trim() };
    for (const pair of rest) {
      const [k, v] = pair.split("=");
      if (k && v) rec[k.trim()] = v.trim();
    }
    const d = fromRecord(rec);
    if (d) devices.push(d);
    else invalid++;
  }
  return { devices, invalid };
}

function parseXml(text: string): ParseResult {
  const devices: ParsedDevice[] = [];
  let invalid = 0;
  const blocks = text.match(/<device\b[\s\S]*?<\/device>/gi) ?? [];
  for (const block of blocks) {
    const rec: Record<string, unknown> = {};
    for (const m of block.matchAll(/<([a-zA-Z0-9_]+)>([^<]*)<\/\1>/g)) rec[m[1]!] = m[2]!.trim();
    const d = fromRecord(rec);
    if (d) devices.push(d);
    else invalid++;
  }
  return { devices, invalid };
}

export function parseDeviceFile(filename: string, text: string): ParseResult {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  let result: ParseResult;
  switch (ext) {
    case "csv":
    case "tsv":
      result = parseCsv(text);
      break;
    case "json":
      result = parseJson(text);
      break;
    case "txt":
      result = parseTxt(text);
      break;
    case "xml":
      result = parseXml(text);
      break;
    case "xlsx":
    case "pptx":
      throw new Error(
        `${ext.toUpperCase()} is a binary package format and cannot be parsed reliably here. Export the sheet as CSV or JSON and upload that instead.`,
      );
    default:
      throw new Error(`Unsupported file type ".${ext}". Supported: CSV, JSON, TXT, XML.`);
  }
  if (result.devices.length === 0) {
    throw new Error(
      "No usable device rows found. Each row needs at least a device/model name, plus optional brand, ram, chipset, cpu, gpu, resolution, refresh_rate, touch_sampling columns.",
    );
  }
  return result;
}
