/* Loads backup/database-snapshot.json into an empty project.
 *
 *   SUPABASE_URL=... SUPABASE_SERVICE_KEY=... node scripts/restore.mjs
 *
 * Needs the service key, not the anon key: row level security is meant to stop
 * exactly this kind of bulk write.
 *
 * Run the migrations first. Tables are inserted in dependency order, because
 * tasks reference users and almost everything else references tasks. */
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_KEY;
if (!url || !key) {
  console.error("Set SUPABASE_URL and SUPABASE_SERVICE_KEY.");
  process.exit(1);
}

const snapshot = JSON.parse(readFileSync(new URL("../backup/database-snapshot.json", import.meta.url)));
const db = createClient(url, key, { auth: { persistSession: false } });

const ORDER = [
  "users", "tasks", "task_assignees", "task_shares", "task_dependencies",
  "recurring_rules", "checklist_ticks", "comments", "stickies", "notepads",
  "focus_picks", "archive_entries", "kpi_entries", "kpi_notes",
];

console.log(`snapshot taken ${snapshot.exported_at}`);
for (const table of ORDER) {
  const rows = snapshot[table] ?? [];
  if (!rows.length) { console.log(`  ${table.padEnd(20)} empty, skipped`); continue; }
  /* In batches: a single insert of everything can exceed the request limit. */
  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await db.from(table).insert(rows.slice(i, i + 200));
    if (error) {
      console.error(`  ${table}: ${error.message}`);
      process.exit(1);
    }
  }
  console.log(`  ${table.padEnd(20)} ${rows.length} rows`);
}
console.log("done");
