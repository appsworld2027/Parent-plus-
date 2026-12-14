// Lane L3 test helper (not a test): a tiny Supabase-shaped client over a DISPOSABLE PGlite database, so the V4+ persona,
// saved-items and session-plan services are proven end to end against the real candidate SQL and RLS. Fictional data only.
import type { PGlite } from '@electric-sql/pglite';

type Result = { data: unknown; error: { message: string; code?: string } | null };
const fail = (e: unknown): Result => ({ data: null, error: { message: String((e as Error).message), code: String((e as { code?: string }).code ?? '') } });

// Every call runs inside a savepoint so a refused write leaves the test's transaction usable.
async function guarded<T>(db: PGlite, run: () => Promise<T>): Promise<T> {
  await db.exec('savepoint c');
  try { const r = await run(); await db.exec('release savepoint c'); return r; } catch (e) { await db.exec('rollback to savepoint c; release savepoint c'); throw e; }
}

export function pgliteClient(db: PGlite) {
  const rpc = async (name: string, args: Record<string, unknown> = {}): Promise<Result> => {
    const keys = Object.keys(args);
    if (!/^[a-z_]+$/.test(name) || keys.some(k => !/^[a-z_]+$/.test(k))) return { data: null, error: { message: 'bad call' } };
    const values = keys.map(k => args[k] !== null && typeof args[k] === 'object' ? JSON.stringify(args[k]) : args[k]);
    try {
      const r = await guarded(db, () => db.query<{ r: unknown }>(`select public.${name}(${keys.map((k, i) => `${k} => $${i + 1}`).join(', ')}) as r`, values));
      return { data: r.rows[0]?.r ?? null, error: null };
    } catch (e) { return fail(e); }
  };
  const from = (table: string) => {
    const where: string[] = []; const values: unknown[] = []; const order: string[] = [];
    let columns = '*'; let limit = ''; let single = false;
    const b: Record<string, unknown> = {};
    b.select = (c: string) => { columns = c; return b; };
    b.eq = (c: string, v: unknown) => { values.push(v); where.push(`${c} = $${values.length}`); return b; };
    b.neq = (c: string, v: unknown) => { values.push(v); where.push(`${c} <> $${values.length}`); return b; };
    b.lte = (c: string, v: unknown) => { values.push(v); where.push(`${c} <= $${values.length}`); return b; };
    b.limit = (n: number) => { limit = ` limit ${Math.floor(n)}`; return b; };
    b.not = (c: string, op: string, v: unknown) => { if (op === 'is' && v === null) where.push(`${c} is not null`); return b; };
    b.order = (c: string, o?: { ascending?: boolean }) => { order.push(`${c} ${o?.ascending === false ? 'desc' : 'asc'}`); return b; };
    b.range = (a: number, z: number) => { limit = ` limit ${z - a + 1} offset ${a}`; return b; };
    b.maybeSingle = () => { single = true; return b; };
    b.then = (resolve: (r: Result) => unknown, reject?: (e: unknown) => unknown) => {
      const sql = `select ${columns} from public.${table}${where.length ? ` where ${where.join(' and ')}` : ''}${order.length ? ` order by ${order.join(', ')}` : ''}${limit}`;
      return guarded(db, () => db.query<Record<string, unknown>>(sql, values))
        .then(r => ({ data: single ? r.rows[0] ?? null : r.rows, error: null }), fail).then(resolve, reject);
    };
    return b;
  };
  return { rpc, from };
}

export const uid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const actAs = (db: PGlite, u: string | null) =>
  db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'}`);
