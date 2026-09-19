import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const version = process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_GIT_COMMIT_REF || `local-${Date.now()}`;
const target = resolve("public/nexus-version.json");

await mkdir(dirname(target), { recursive: true });
await writeFile(target, JSON.stringify({ version, generatedAt: new Date().toISOString() }) + "\n", "utf8");
console.log(`NEXUS build version: ${version}`);
