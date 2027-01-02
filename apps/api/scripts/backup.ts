// A full, READ-ONLY backup of the platform: every table of the `public` schema (and the applied migrations), one JSON
// object per line, from one consistent snapshot; every stored file; and a manifest with row counts and checksums.
// Nothing is written to the project.
//   pnpm --filter @rasd/api db:backup              (tables + files)
//   pnpm --filter @rasd/api db:backup --no-files   (tables only)
// Saved in apps/api/data/backups/<time>/ — that folder is personal data: it is ignored by git and must stay private.
// Sign-in accounts: id and email only. Password hashes stay in Supabase (its own daily backups cover them).
// To restore a row: insert into public.<table> select * from jsonb_populate_record(null::public.<table>, '<line>')
import { createHash } from "node:crypto";
import { appendFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";
import "../src/load-env.js";

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) throw new Error("DATABASE_URL is required");
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const root = process.env.RASD_BACKUP_DIR?.trim() || fileURLToPath(new URL("../data/backups/", import.meta.url));
const dir = join(root, stamp);
mkdirSync(join(dir, "tables"), { recursive: true });

const sha256 = (file: string) => createHash("sha256").update(readFileSync(file)).digest("hex");
const sql = postgres(databaseUrl, { prepare: false, max: 1, onnotice: () => {} });
const tables: Record<string, { rows: number; bytes: number; sha256: string }> = {};
const files: Record<string, { bytes: number; sha256: string }> = {};
const missing: string[] = [];
let paths: string[] = [];

/** Every stored file, a few at a time. */
async function saveFiles() {
  const client = createClient(process.env.SUPABASE_URL!.trim(), process.env.SUPABASE_SECRET_KEY!.trim(), { auth: { persistSession: false } });
  const bucket = client.storage.from(process.env.SUPABASE_STORAGE_BUCKET?.trim() || "attachments");
  const queue = [...paths];
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let path = queue.shift(); path; path = queue.shift()) {
      const { data, error } = await bucket.download(path);
      if (error || !data) { missing.push(path); continue; }
      const target = join(dir, "files", path);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, Buffer.from(await data.arrayBuffer()));
      files[path] = { bytes: statSync(target).size, sha256: sha256(target) };
    }
  }));
}

let saving: Promise<void> = Promise.resolve();
try {
  await sql.begin("isolation level repeatable read read only", async tx => {
    const list = (await tx`select tablename from pg_tables where schemaname = 'public' order by tablename`).map(row => String(row.tablename));
    paths = (await tx`select storage_path from attachments`).map(row => String(row.storage_path));
    if (list.includes("images")) paths.push(...(await tx`select storage_path from images`).map(row => String(row.storage_path)));
    if (!process.argv.includes("--no-files")) saving = saveFiles();
    const sources = [
      ...list.map(name => ({ name, query: `select * from public."${name}"` })),
      { name: "_schema_migrations", query: "select version, name from supabase_migrations.schema_migrations" },
      { name: "_auth_users", query: "select id, email, created_at from auth.users" },
    ];
    for (const source of sources) {
      const file = join(dir, "tables", `${source.name}.jsonl`);
      writeFileSync(file, "");
      const [{ expected }] = await tx.unsafe(`select count(*)::int as expected from (${source.query}) as t`);
      let rows = 0;
      await tx.unsafe(`select to_jsonb(t)::text as line from (${source.query}) as t`).cursor(200, batch => {
        rows += batch.length;
        appendFileSync(file, batch.map(row => `${row.line}\n`).join(""));
      });
      if (rows !== Number(expected)) throw new Error(`${source.name}: saved ${rows} of ${expected} rows`);
      tables[source.name] = { rows, bytes: statSync(file).size, sha256: sha256(file) };
    }
  });
  await saving;
} finally { await sql.end(); }

writeFileSync(join(dir, "manifest.json"), JSON.stringify({ takenAt: new Date().toISOString(), tables, files, missing }, null, 2));
const total = Object.values(files).reduce((sum, file) => sum + file.bytes, 0);
console.log(`backup: ${dir}`);
console.log(`${Object.keys(tables).length} tables, ${Object.values(tables).reduce((sum, table) => sum + table.rows, 0)} rows`);
console.log(`${Object.keys(files).length} of ${paths.length} files (${(total / 1024 / 1024).toFixed(1)} MB)${missing.length ? `, ${missing.length} not found in storage` : ""}`);
