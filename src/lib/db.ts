import "server-only";
import postgres from "postgres";

/**
 * Self-hosted PostgreSQL. The app logs in as a plain role that is a member of `anon` and
 * `authenticated`; every query runs in a transaction that switches to one of them and sets
 * request.uid / request.role, so the row-level-security policies in the migrations apply as written.
 */
const globalForDb = globalThis as unknown as { __qrpaySql?: postgres.Sql };

export function sql() {
  if (!globalForDb.__qrpaySql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    globalForDb.__qrpaySql = postgres(url, {
      max: 10,
      idle_timeout: 30,
      prepare: false,
      onnotice: () => {},
      connection: { TimeZone: "UTC" },
      // Timestamps come back as ISO strings (what the app's types and the old client used);
      // bigint counts as numbers.
      types: {
        isoTime: {
          to: 1184,
          from: [1114, 1184],
          serialize: (x: unknown) => (x instanceof Date ? x.toISOString() : String(x)),
          parse: (x: string) => {
            let v = x.replace(" ", "T").replace(/([+-]\d\d)$/, "$1:00");
            if (!/(Z|[+-]\d\d:\d\d)$/.test(v)) v += "Z";
            return new Date(v).toISOString();
          },
        },
        int8: { to: 20, from: [20], serialize: (x: unknown) => String(x), parse: (x: string) => Number(x) },
      },
    });
  }
  return globalForDb.__qrpaySql;
}

export type Tx = postgres.TransactionSql;

/** Runs `fn` as the signed-in merchant (uid) or as an anonymous payer (uid = null). */
export async function asUser<T>(uid: string | null, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return sql().begin(async (tx) => {
    await tx.unsafe(uid ? "set local role authenticated" : "set local role anon");
    await tx`select set_config('request.uid', ${uid ?? ""}, true), set_config('request.role', ${uid ? "authenticated" : "anon"}, true)`;
    return fn(tx);
  }) as Promise<T>;
}

export type DbError = { code?: string; message: string };
export type DbResult<T> = { data: T; error: null } | { data: null; error: DbError };

const ident = (s: string) => {
  if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw new Error(`bad identifier: ${s}`);
  return `"${s}"`;
};

/** Plain objects become jsonb; everything else is passed as a parameter. */
function param(values: unknown[], v: unknown) {
  if (v !== null && typeof v === "object" && !(v instanceof Date) && !Array.isArray(v)) {
    values.push(JSON.stringify(v));
    return `$${values.length}::jsonb`;
  }
  values.push(v);
  return `$${values.length}`;
}

function toError(e: unknown): DbError {
  const err = e as { code?: string; message?: string };
  return { code: err.code, message: err.message ?? String(e) };
}

type Filter = { col: string; op: "=" | "in"; value: unknown };

/**
 * A small subset of the query-builder API the code was written against (from/select/insert/update/
 * delete/eq/in/order/limit/single/maybeSingle). Every statement runs through asUser().
 */
class Query<T = unknown> implements PromiseLike<DbResult<T>> {
  private kind: "select" | "insert" | "update" | "delete" = "select";
  private columns = "*";
  private rows: Record<string, unknown>[] = [];
  private patch: Record<string, unknown> = {};
  private filters: Filter[] = [];
  private orders: { col: string; asc: boolean }[] = [];
  private max: number | null = null;
  private returning: string | null = null;
  private one: "single" | "maybe" | null = null;

  constructor(
    private uid: string | null,
    private table: string,
  ) {}

  select(cols = "*") {
    if (this.kind === "select") this.columns = cols;
    else this.returning = cols;
    return this;
  }
  insert(v: Record<string, unknown> | Record<string, unknown>[]) {
    this.kind = "insert";
    this.rows = Array.isArray(v) ? v : [v];
    return this;
  }
  update(v: Record<string, unknown>) {
    this.kind = "update";
    this.patch = v;
    return this;
  }
  delete() {
    this.kind = "delete";
    return this;
  }
  eq(col: string, value: unknown) {
    this.filters.push({ col, op: "=", value });
    return this;
  }
  in(col: string, value: unknown[]) {
    this.filters.push({ col, op: "in", value });
    return this;
  }
  order(col: string, opts?: { ascending?: boolean }) {
    this.orders.push({ col, asc: opts?.ascending !== false });
    return this;
  }
  limit(n: number) {
    this.max = n;
    return this;
  }
  single() {
    this.one = "single";
    return this as unknown as Query<T>;
  }
  maybeSingle() {
    this.one = "maybe";
    return this as unknown as Query<T>;
  }

  private cols(list: string) {
    return list.trim() === "*" ? "*" : list.split(",").map((c) => ident(c.trim())).join(", ");
  }

  private build() {
    const values: unknown[] = [];
    const where = this.filters.length
      ? " where " +
        this.filters
          .map((f) => {
            if (f.op === "in") {
              values.push(f.value);
              return `${ident(f.col)} = any($${values.length})`;
            }
            return `${ident(f.col)} = ${param(values, f.value)}`;
          })
          .join(" and ")
      : "";
    const t = `public.${ident(this.table)}`;
    let text: string;
    if (this.kind === "select") {
      text = `select ${this.cols(this.columns)} from ${t}${where}`;
      if (this.orders.length) text += " order by " + this.orders.map((o) => `${ident(o.col)} ${o.asc ? "asc" : "desc"}`).join(", ");
      if (this.max != null) text += ` limit ${Math.floor(this.max)}`;
    } else if (this.kind === "insert") {
      const keys = Object.keys(this.rows[0] ?? {});
      const tuples = this.rows.map((r) => `(${keys.map((k) => param(values, r[k])).join(", ")})`);
      text = `insert into ${t} (${keys.map(ident).join(", ")}) values ${tuples.join(", ")}`;
    } else if (this.kind === "update") {
      const sets = Object.entries(this.patch).map(([k, v]) => `${ident(k)} = ${param(values, v)}`);
      text = `update ${t} set ${sets.join(", ")}${where}`;
    } else {
      text = `delete from ${t}${where}`;
    }
    if (this.kind !== "select" && this.returning) text += ` returning ${this.cols(this.returning)}`;
    return { text, values };
  }

  async run(): Promise<DbResult<T>> {
    try {
      const { text, values } = this.build();
      const rows = await asUser(this.uid, (tx) => tx.unsafe(text, values as never[]));
      const list = Array.from(rows) as unknown[];
      if (this.one) {
        if (list.length === 0 && this.one === "single") return { data: null, error: { code: "PGRST116", message: "no rows" } };
        return { data: (list[0] ?? null) as T, error: null };
      }
      return { data: list as T, error: null };
    } catch (e) {
      return { data: null, error: toError(e) };
    }
  }

  then<A = DbResult<T>, B = never>(ok?: ((v: DbResult<T>) => A | PromiseLike<A>) | null, no?: ((r: unknown) => B | PromiseLike<B>) | null) {
    return this.run().then(ok, no);
  }
}

/** Calls a SQL function with named arguments and returns its single value. */
async function rpc<T = unknown>(uid: string | null, fn: string, args: Record<string, unknown> = {}): Promise<DbResult<T>> {
  try {
    const values: unknown[] = [];
    const named = Object.entries(args).map(([k, v]) => `${ident(k)} => ${param(values, v)}`);
    const rows = await asUser(uid, (tx) => tx.unsafe(`select public.${ident(fn)}(${named.join(", ")}) as r`, values as never[]));
    return { data: (rows[0]?.r ?? null) as T, error: null };
  } catch (e) {
    return { data: null, error: toError(e) };
  }
}

/** Database handle scoped to one user (or to an anonymous payer). */
// Loosely typed on purpose, like the client the call sites were written for; callers cast rows.
/* eslint-disable @typescript-eslint/no-explicit-any */
export function db(uid: string | null) {
  return {
    from: <T = any>(table: string) => new Query<T>(uid, table),
    rpc: <T = any>(fn: string, args?: Record<string, unknown>) => rpc<T>(uid, fn, args),
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */
