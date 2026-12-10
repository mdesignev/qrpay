// Applies db/migrations/*.sql in order (each once, inside a transaction), then makes sure the
// app's login role exists with the right memberships. Run with the database owner:
//   ADMIN_DATABASE_URL=postgres://postgres:…@db:5432/qrpay APP_DB_USER=qrpay_app APP_DB_PASSWORD=… node scripts/migrate.mjs
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, "..", "db", "migrations");
const url = process.env.ADMIN_DATABASE_URL;
if (!url) throw new Error("ADMIN_DATABASE_URL is not set");
const sql = postgres(url, { max: 1, onnotice: () => {} });

try {
  await sql`create table if not exists public.schema_migrations (name text primary key, applied_at timestamptz not null default now())`;
  await sql`revoke all on public.schema_migrations from public`;
  const done = new Set((await sql`select name from public.schema_migrations`).map((r) => r.name));
  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  for (const f of files) {
    if (done.has(f)) continue;
    const text = await readFile(path.join(dir, f), "utf8");
    await sql.begin(async (tx) => {
      await tx.unsafe(text);
      await tx`insert into public.schema_migrations (name) values (${f})`;
    });
    console.log(`applied ${f}`);
  }
  // The migrations table is bookkeeping, not app data.
  await sql`revoke all on public.schema_migrations from anon, authenticated, service_role`;

  const user = process.env.APP_DB_USER ?? "qrpay_app";
  const pass = process.env.APP_DB_PASSWORD;
  if (!/^[a-z_][a-z0-9_]*$/.test(user)) throw new Error("bad APP_DB_USER");
  if (pass) {
    const exists = (await sql`select 1 from pg_roles where rolname = ${user}`).length > 0;
    await sql.unsafe(`${exists ? "alter" : "create"} role "${user}" login password '${pass.replace(/'/g, "''")}'`);
    await sql.unsafe(`grant anon, authenticated to "${user}"`);
    // Sign-in tables are handled by the app itself, outside row-level security.
    await sql.unsafe(`grant usage on schema auth to "${user}"`);
    await sql.unsafe(`grant select, insert, update, delete on auth.users, auth.sessions, auth.otp_codes to "${user}"`);
    await sql.unsafe(`grant usage on all sequences in schema auth to "${user}"`);
    console.log(`role ${user} ready`);
  }
  // Staff (admin dashboard): every address in ADMIN_EMAILS that has signed in at least once.
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (admins.length) {
    const added = await sql`insert into public.staff (user_id)
      select id from auth.users where email = any(${admins}) on conflict do nothing returning user_id`;
    console.log(`staff: ${added.length} added (${admins.length} listed)`);
  }
  console.log("migrations up to date");
} finally {
  await sql.end();
}
