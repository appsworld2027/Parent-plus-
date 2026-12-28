// @ts-nocheck
// P360: the class review sheet for the probes: a pretend server that can fail in every way, and the way to each step.
import { from } from './harness';
export const ROOT = '[data-testid=v6-review-sheet]', WORDS = 'Aarav was unsure at first but became more confident. The gallery walk worked really well. Rohan helped a friend finish.';
export const S = from('class-review.support');
/** Between the app and the fixtures. window.__rule[name]: 'never' | 'cut' | 'html' | 'empty' | {status, body} | {ok: body}. __lose[name]: how many answers are lost after the server saved. __stop: the phone says online and nothing answers. */
export async function wire(page) {
  await page.addInitScript(() => {
    const w = window; w.__sent = []; w.__rule = JSON.parse(sessionStorage.getItem('__rule') || '{}'); w.__lose = {}; w.__reviews = JSON.parse(sessionStorage.getItem('__reviews') || '{}'); w.__by = JSON.parse(sessionStorage.getItem('__by') || '{}');
    const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } }), never = o => new Promise((_, no) => o?.signal?.addEventListener('abort', () => no(new DOMException('aborted', 'AbortError'))));
    document.addEventListener('readystatechange', () => { if (document.readyState !== 'interactive') return; const inner = w.fetch.bind(w);
      w.fetch = async (i, o) => { const url = String(i?.url ?? i), name = url.split('?')[0].split('/').pop(), method = o?.method ?? 'GET'; if (!url.includes('.supabase.co')) return inner(i, o); if (!navigator.onLine) throw new TypeError('Failed to fetch');
        if (method !== 'GET') w.__sent.push({ name, body: typeof o?.body === 'string' ? o.body : o?.body?.constructor?.name ?? '' }); if (w.__stop) return never(o); const r = w.__rule[name];
        if (r === 'never') return never(o); if (r === 'cut') throw new TypeError('Failed to fetch'); if (r === 'html') return new Response('<html>Bad gateway</html>', { status: 200, headers: { 'Content-Type': 'application/json' } }); if (r === 'empty') return new Response('', { status: 200 }); if (r?.wait) { await new Promise(f => setTimeout(f, r.wait)); return json(r.ok); } if (r?.status) return json(r.body ?? {}, r.status); if (r && 'ok' in r) return json(r.ok);
        if (name === 'class_reviews' && method === 'GET') return json(Object.values(w.__reviews).map(x => ({ id: x.id, revision: x.revision, aim: x.aim ?? null, pace: null, class_notes: [], coach_reflections: [] })));
        if (name !== 'save_class_review') return inner(i, o);
        const b = JSON.parse(o.body), q = b.p_review, had = w.__by[q.id], now = w.__reviews[q.session]; let a;
        if (had?.print === o.body) a = had.answer; else if (now ? now.id !== q.id || now.revision !== b.p_expected_revision : b.p_expected_revision !== 0) return json({ code: 'P0409', hint: 'changed', message: 'refused' }, 400);
        else { const n = w.__reviews[q.session] = { id: q.id, revision: (now?.revision ?? 0) + 1, aim: q.aim, lines: [...(now?.lines ?? []), ...b.p_lines.map(l => l.body)] }; a = { id: q.id, revision: n.revision, saved_at: '2026-12-21T11:40:00Z', joined: 0 }; w.__by[q.id] = { print: o.body, answer: a }; sessionStorage.setItem('__reviews', JSON.stringify(w.__reviews)); sessionStorage.setItem('__by', JSON.stringify(w.__by)); }
        if (w.__lose[name] > 0) { w.__lose[name]--; throw new TypeError('Failed to fetch'); } return json(a); }; });
  });
}
export const rule = (page, r) => page.evaluate(x => { Object.assign(window.__rule, x); }, r);
export const sent = (page, name) => page.evaluate(n => window.__sent.filter(s => s.name === n).map(s => s.body), name);
export const reviews = page => page.evaluate(() => Object.values(window.__reviews));
export const text = page => page.evaluate(r => document.querySelector(r)?.innerText ?? '(no sheet)', ROOT);
export const has = (page, words, ms = 5000) => page.locator(ROOT).getByText(words).first().waitFor({ timeout: ms }).then(() => true, () => false);
export const press = (page, name, o = {}) => page.locator(ROOT).getByRole('button', { name, exact: typeof name === 'string', ...o }).first().click();
export const OFF = { 'review-sort': { status: 503, body: { code: 'OFF' } }, 'review-words': { status: 503, body: { code: 'OFF' } } };
export async function open(page, rules = OFF, data = {}, who) { await wire(page); await S.openReview(page, who, data); await rule(page, rules); await page.waitForTimeout(500); /* the sheet slides in for 0.3 s; nobody presses a key before that */ }
export const write = async (page, words = WORDS) => { await press(page, 'Write'); await page.getByLabel('Your words about the class').fill(words); };
export const talk = async (page, seconds = 40) => { await press(page, 'Start recording'); await has(page, '● Recording on this phone'); await page.clock.setFixedTime(new Date(Date.parse(S.AFTER) + seconds * 1000)); await page.waitForTimeout(500); await press(page, 'Stop and listen'); await has(page, 'Listen back'); const c = page.locator(ROOT).getByRole('checkbox', { name: /My academy allows/ }); if (await c.count()) await c.click(); };
export const saveButton = page => page.locator(ROOT).getByRole('button', { name: /^Save \d+ notes?$/ });
export const save = async page => { await saveButton(page).click(); return has(page, /^Saved$/, 8000); };
