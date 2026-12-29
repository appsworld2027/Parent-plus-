// P401: random walks over the real form store and the real choice of a number, with a pretend server that keeps what the real functions keep, and a second window that starts as a copy of the first. Fictional data. RUNS, SEED and WINDOWS from the environment.
// Known limit (P404): with two copied windows, new words that take over the number of an unanswered message leave their own number behind; the other window still has it, and the same words approved there too go twice (SEED=2 or 3 with RUNS=16000). With WINDOWS=1 nothing is found.
import { expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../src/auth/client', () => ({ supabase: {} }));
vi.mock('../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
import { createForms, numbered, type Written } from '../src/v6/students/formStore';
import { oneNumber } from '../src/v6/students/oneSend';
import { FirstMessage } from '../src/voice/service';

const RUNS = Number(process.env.RUNS ?? 1500), SEED = Number(process.env.SEED ?? 1), WINDOWS = Number(process.env.WINDOWS ?? 2), U = ['u1', 'a1', 'b1'] as const, KIDS = ['k1', 'k2'];
const rng = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const seen = { sent: 0, gone: 0, unknown: 0, retry: 0, windows: 0, late: 0, tooLate: 0 };
async function walk(seed: number) {
  const r = rng(seed), pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)], trace: string[] = [], bad = (what: string) => { throw new Error(`${what} (seed ${seed})\n${trace.join('\n')}`); };
  const notes = new Map<string, { revision: number; text: string; child: string }>(), went = new Map<string, { text: string; child: string }>(); let blind = false, n = 0;
  /** Requests the coach had no answer to, still on their way: each arrives at any moment, also between two steps of a later send, or never. */
  const way: (() => void)[] = [], drift = () => { for (let i = way.length; i--;) if (r() < 0.12) way.splice(i, 1)[0](); };
  const rc = { stored: async (id: string) => { drift(); const there = await look(id); drift(); return there; }, rpc: async (name: string, a: any) => { drift(); const x = await save(name, a); drift(); return x; } } as never;
  const look = async (id: string) => { if (blind) throw new Error('Failed to fetch'); const x = notes.get(id); return x ? { revision: x.revision, gone: went.has(id) } : null; },
    save = async (name: string, a: any) => { const x = notes.get(a.target_observation); if (name === 'save_observation' && x && !went.has(a.target_observation) && x.revision === a.expected_revision) { x.revision++; return { data: null, error: null }; } return { data: null, error: name === 'save_observation' ? { message: 'Observation changed' } : null }; };
  const open = async (m: Map<string, string>) => { const store = createForms({ getItem: async k => m.get(k) ?? null, setItem: async (k, v) => { m.set(k, v); }, removeItem: async k => { m.delete(k); } }); await store.restore('u1', 'a1'); return { m, store, toks: new Map<string, 'here' | 'done'>(), told: new Set<string>() }; };
  type Win = Awaited<ReturnType<typeof open>>; const wins: Win[] = [await open(new Map())], allowed = new Map<string, number>(), allow = (k: string) => allowed.set(k, (allowed.get(k) ?? 1) + 1), past: { child: string; text: string }[] = [];
  const typedIn = (w: Written) => w.form.mode === 'type', part = (w: Written) => (typedIn(w) ? w.form.text : w.form.next ?? ''), put = (w: Win, to: Written) => w.store.keep(...U, numbered(to)), into = (w: Written, text: string): Written => ({ ...w, form: { ...w.form, ...(typedIn(w) ? { text } : { next: text || undefined }) } });
  const drop = (w: Win, text: string) => text.split(' ').filter(Boolean).forEach(t => w.toks.set(t, 'done'));
  const flight: (() => Promise<void>)[] = [];
  const send = async (w: Win, anyway = false): Promise<void> => {
    const now = w.store.written(...U), text = part(now), child = now.form.who; if (!text || !child) return; const key = `${child} ${text}`, kid = [{ id: child, name: 'X' }], store = w.store;
    let first; try { first = await oneNumber(store, { user: 'u1', place: 'a1', batch: 'b1', now }, { academy: 'a1', batch: 'b1', child, text, starts: [], inClass: kid, everyone: kid, skills: [], milestone: '' }, { anyway }, rc); }
    catch (e) { if (!(e instanceof FirstMessage)) throw e; trace.push(`  ${key}: first ${e.how} ${e.item}`); if (e.how === 'went') { seen.gone++; if (!went.has(e.item)) bad('SAID GONE, it had not'); w.told.add(e.item); } else seen.unknown++; const that = went.get(e.item); if (that?.text === text && that.child === child) allow(key); /* told about these very words: another tap is the coach's own wish */ if (e.how === 'went' && r() < 0.6) return send(w, true); return; }
    if (w.told.has(first.id)) bad(`a number of a finished send is used again: ${first.id}`);
    const going = store.approve(...U, now, first), id = first.id; past.push({ child, text }); trace.push(`  approve '${key}' as ${id}`);
    // The save.
    const x = notes.get(id); let revision = 0, no = false; if (went.has(id) ? went.get(id)!.text !== text || went.get(id)!.child !== child : !!x && x.child !== child) no = true; else { if (!x) notes.set(id, { revision: 1, text, child }); else if (x.text !== text) { x.text = text; x.revision++; } revision = notes.get(id)!.revision; } drift();
    if (no) { if (went.has(id)) { store.over('u1', 'a1', id, { batch: 'b1', w: now }); w.told.add(id); trace.push('  words went: gone'); return; } return bad('the server refuses another child under this number for ever'); }
    const how = pick(['ok', 'ok', 'after', 'before', 'late', 'no'] as const);
    flight.push(async () => {
      trace.push(`  answer ${id} ${how}`); const stale = !went.has(id) && notes.get(id)!.revision !== revision;
      if (how === 'late') { way.push(() => { if (went.has(id) || notes.get(id)!.revision !== revision) { seen.tooLate++; return; } seen.late++; went.set(id, { text, child }); trace.push(`  arrives late: '${key}' as ${id}`); const twins = [...went.values()].filter(q => q.child === child && q.text === text).length; if (twins > (allowed.get(key) ?? 1)) bad(`TWICE, late '${key}'`); }); store.failed('u1', 'a1', id, false); return; }
      if (how === 'before') { store.failed('u1', 'a1', id, false); return; } if (how === 'no' || stale) { store.failed('u1', 'a1', id, true); return; }
      if (!went.has(id)) { went.set(id, { text, child }); const twins = [...went.values()].filter(q => q.child === child && q.text === text).length; if (twins > (allowed.get(key) ?? 1)) bad(`TWICE '${key}'`); } else seen.retry++;
      if (how === 'after') { store.failed('u1', 'a1', id, false); return; }
      if (went.get(id)!.text !== text || went.get(id)!.child !== child) bad('SENT, but other words went'); seen.sent++; w.told.add(id); store.forget(...U, going); if (![...store.open(...U, now, child)].every(q => q.id !== id)) bad('a finished send is still open');
      await store.settled(); if ((w.m.get('parentplus.feedback-forms.v1') ?? '').includes(id)) bad('a finished number is still on the phone'); drop(w, text);
    }); if (r() < 0.75) await flight.pop()!();
  };
  for (let i = 0; i < 40; i++) {
    const w = pick(wins), now = w.store.written(...U), x = r(); trace.push(`${wins.indexOf(w)}: ${x.toFixed(2)} ${now.form.who} ${now.form.mode} '${part(now)}'`); blind = r() < 0.25; drift();
    if (x < 0.15) w.store.written(...U, pick(KIDS));
    else if (x < 0.32) { if (!now.form.who) continue; const t = `T${++n}`; w.toks.set(t, 'here'); put(w, into(now, `${part(now)} ${t}`.trim())); }
    else if (x < 0.38) { drop(w, part(now)); put(w, into(now, '')); }
    else if (x < 0.46) { const p = pick(past); if (!p || part(now) || p.child !== now.form.who || p.text.split(' ').some(t => w.toks.get(t) !== 'done')) continue; p.text.split(' ').forEach(t => w.toks.set(t, 'here')); allow(`${p.child} ${p.text}`); put(w, into(now, p.text)); }
    else if (x < 0.52) put(w, { ...now, form: { ...now.form, mode: typedIn(now) ? 'quick' : 'type' } });
    else if (x < 0.58) { const to = pick(KIDS), a = w.store.turnTo(...U, to); /* both ways go along, not only the one that is open */ if (now.form.who !== to) for (const at of ['text', 'next'] as const) if (now.form[at] && a.form[at] === now.form[at]) allow(`${to} ${now.form[at]}`); }
    else if (x < 0.82) { if (flight.length) await flight.shift()!(); await send(w); }
    else if (x < 0.90) { while (flight.length) await flight.shift()!(); const k = wins.indexOf(w); await w.store.settled(); wins[k] = { ...await open(w.m), toks: w.toks, told: w.told }; }
    else if (x < 0.94 && wins.length < WINDOWS) { await w.store.settled(); seen.windows++; wins.push({ ...await open(new Map(w.m)), toks: new Map(w.toks) }); }
    for (const v of wins) { await v.store.settled(); const raw = v.m.get('parentplus.feedback-forms.v1') ?? '{}', forms = Object.values((JSON.parse(raw).places?.a1 ?? {}) as Record<string, Written>).map(f => `${f.form.text} ${f.form.next ?? ''}`).join(' ').split(' '); for (const [t, k] of v.toks) if (k === 'here' && !forms.includes(t)) bad(`LOST ${t}`); }
  }
}
it('random walks: each approved message once, never "Sent" for one that did not arrive, no typed word lost', async () => {
  const found: string[] = []; for (let s = 0; s < RUNS && found.length < 2; s++) await walk(SEED * 1e6 + s).catch(e => { found.push((e as Error).message); });
  expect(found.sort((a, b) => a.length - b.length)[0]).toBeUndefined(); if (RUNS >= 1500 && WINDOWS > 1) for (const k of Object.values(seen)) expect(k).toBeGreaterThan(100);
}, 120_000);
