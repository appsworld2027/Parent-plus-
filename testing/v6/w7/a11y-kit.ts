// W7 lane A11Y: reaches every V6 screen on the fixtures, and measures what a person with a screen reader, a keyboard, a small phone or a bad network meets.
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import * as W6 from '../w6-support';
import * as CL from '../classesFixture';
import * as ST from '../studentsBackend';
import * as WK from '../week-support';
import * as IDN from '../identityFixture';
import * as INV from '../invitedBackend';
import * as PAR from '../parent-support';
import * as LOOK from '../lookFixture';
import { backend } from '../../../e2e/support/backend';

export const OUT = '/tmp/claude-0/s/088294314898/scratchpad/a11y/';
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
export type Opt = { size?: 'S' | 'M' | 'L'; palette?: string; theme?: string; subject?: 'drawing' | 'phonetics' | 'gymnastics' | 'football' };
/** Network switch laid over whichever fixture is used: window.__net.mode = ok | offline | slow | hang | 500 (only `only` when set). Every request is noted in __net.log. */
export async function prepare(page: Page, o: Opt = {}, mode = 'ok', when: string | null = null) {
  const go = page.goto.bind(page); let done = false;
  (page as any).goto = async (url: string, x: any) => {
    if (!done) { done = true;
      await page.route(`https://${IDN.HOST}/**`, async r => { const h = { ...r.request().headers() }; delete h.origin; delete h.referer; await r.fulfill({ response: await r.fetch({ url: r.request().url().replace(`https://${IDN.HOST}`, 'http://127.0.0.1:18090'), headers: h }) }); });
      await page.addInitScript(([o, mode, when]) => { const w = window as any, inner = w.fetch.bind(w); w.__net = { mode, log: [], only: null, delay: 3000, when, fired: false };
        w.fetch = async (i: any, n: any) => { const u = String(typeof i === 'string' ? i : i.url ?? i), m = n?.method ?? 'GET', N = w.__net;
          if (!u.includes('.supabase.co')) return inner(i, n);
          const short = u.replace(/^https?:\/\/[^/]+/, '').split('?')[0], hit = (!N.only || new RegExp(N.only).test(short)) && (!N.when || (N.fired ||= !!document.querySelector(`[data-testid=v6-${N.when}]`))); N.log.push([m, short, String(n?.body ?? '').slice(0, 400), hit ? N.mode : 'ok']);
          if (hit) { if (N.mode === 'offline') throw new TypeError('Failed to fetch'); if (N.mode === '500') return new Response(JSON.stringify({ message: 'Fictional failure' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
            if (N.mode === 'lost') { await inner(i, n); throw new TypeError('Failed to fetch'); }
            if (N.mode === 'slow' || N.mode === 'hang') await new Promise((ok, no) => { const t = w.__realSetTimeout(ok, N.mode === 'slow' ? N.delay : 20000); n?.signal?.addEventListener('abort', () => { clearTimeout(t); no(new DOMException('Aborted', 'AbortError')); }); }); }
          if (short.endsWith('/coach_look') && m === 'GET' && (o.size || o.palette || o.theme)) { const r = await inner(i, n), was = await r.json().catch(() => ({})), one = Array.isArray(was) ? was[0] ?? {} : was ?? {}, row = { ...one, ...(o.size && { size_id: `size:${o.size}` }), ...(o.palette && { palette_id: o.palette }), ...(o.theme && { theme_id: o.theme }) };
            return new Response(JSON.stringify(Array.isArray(was) ? [row] : row), { status: 200, headers: { 'Content-Type': 'application/json' } }); }
          return inner(i, n); }; }, [o, mode, when] as const);
      await page.addInitScript(() => { (window as any).__realSetTimeout = window.setTimeout.bind(window); });
    }
    return go(url, x);
  };
}
export const net = (page: Page, mode: string, only: string | null = null) => page.evaluate(([m, o]) => { Object.assign((window as any).__net, { mode: m, only: o }); }, [mode, only] as const);
const btn = (p: Page, n: string | RegExp) => p.getByRole('button', { name: n, ...(typeof n === 'string' ? { exact: true } : {}) });
const idx = (o: Opt) => ['drawing', 'phonetics', 'gymnastics', 'football'].indexOf(o.subject ?? 'drawing');
type Opener = (p: Page, o: Opt) => Promise<unknown>;
const w6 = (data: any, ...steps: (string | RegExp)[]): Opener => async (p, o) => { await W6.openToday(p, W6.SUBJECTS[idx(o)], { ...data, size: o.size }); for (const s of steps) await btn(p, s).first().click(); };
const cls = (then: (p: Page) => Promise<unknown>, more: any = {}): Opener => async (p, o) => { await CL.open(p, { subject: o.subject ?? 'drawing', size: o.size ?? 'M', ...more }); await then(p); };
const stu = (then: (p: Page, w: any) => Promise<unknown>): Opener => async (p, o) => { const w = ST.SUBJECTS[idx(o)]; await ST.signIn(p, w, { size: o.size }); await then(p, w); };
const idn = (s: IDN.ScreenName): Opener => async (p, o) => { await IDN.open(p, IDN.SUBJECTS[idx(o)], { live: true, size: o.size }); await IDN.go(p, s); };
const newCoach = async (p: Page) => { await backend(p, { academy: false }); await p.goto('/'); await btn(p, 'I already have an account').click(); await p.getByLabel('Email', { exact: true }).fill('coach@example.test'); await p.getByLabel('Password', { exact: true }).fill('fictional-password'); await btn(p, 'Sign in').click(); await p.getByTestId('v6-profile').waitFor(); await p.getByLabel('Name', { exact: true }).fill('Ananya'); await p.getByRole('checkbox', { name: 'Drawing & Art', exact: true }).click(); };
const inv = (step: string | null, extra: any = {}): Opener => p => INV.invited(p, { saved: [], step, ...extra }) as any;
const kid = (n: number, o: any = {}) => ({ id: `00000000-0000-4000-8000-00000000000${n}`, academy_id: 'academy-test', enrolment_id: `e${n}`, billing_month: '2026-12-01', due_on: '2026-12-31', amount_paise: 200000, paid_paise: n ? 200000 : 0, balance_paise: n ? 0 : 200000, excess_paise: 0, test_paise: 0, status: n ? 'paid' : 'due', ...o });
const ENQ = { tables: { visitor_requests: [{ id: 'r1', child_name: 'Priya’s child', guardian_phone: '9876543210', note: 'Is there a trial class on Saturday?', status: 'new', created_at: '2026-12-20T10:00:00Z', child_age: 6, parent_first_name: 'Priya' }] } };
const ACAD = { rpcs: { v6_academy_members: [{ name: 'Meera Rao', role: 'owner', subject: null }, { name: 'Ananya', role: 'coach', subject: 'drawing' }, { name: 'Neha', role: 'coach', subject: 'phonetics' }], create_coach_invite: { id: 'i1', token: 'ab'.repeat(32), expires_at: '2027-01-04T00:00:00Z' } } };
const plan = (t: string) => cls(async p => { await CL.toClass(p); await p.getByText(t, { exact: true }).click(); });
const guest = (then?: string): Opener => async (p, o) => { await PAR.openGuest(p, PAR.guestAnswers(PAR_WHO(o), o.size)); if (then) await btn(p, then).first().click(); };
const PAR_WHO = (o: Opt) => W6.SUBJECTS[idx(o)] as any;
/** [V6-SCR number, test id, opener] in the order of TRACE.csv. */
export const SCREENS: [number, string, Opener][] = [
  [1, 'welcome', async p => { await p.goto('/'); }],
  [2, 'account', async p => { await p.goto('/'); await btn(p, /Get started/).click(); }],
  [3, 'profile', newCoach],
  [4, 'academy', async p => { await newCoach(p); await btn(p, 'Continue').click(); }],
  [5, 'b_schedule', (p, o) => WK.atStepThree(p, WK.SUBJECTS[idx(o)])],
  [6, 'b_review', (p, o) => WK.toReview(p, WK.SUBJECTS[idx(o)])],
  [7, 'build', async (p, o) => { await WK.toReview(p, WK.SUBJECTS[idx(o)]); await btn(p, 'Confirm my week').click(); await btn(p, /profile is ready/).waitFor({ timeout: 20000 }); }],
  [8, 'profprev', async (p, o) => { await WK.toReview(p, WK.SUBJECTS[idx(o)]); await btn(p, 'Confirm my week').click(); await btn(p, /profile is ready/).click({ timeout: 20000 }); }],
  [9, 'personalise', async (p, o) => { const s = LOOK.SUBJECTS[idx(o)]; await LOOK.signIn(p, LOOK.account(s[0], s[2])); await LOOK.openPersonalise(p); }],
  [10, 'invite', inv(null)], [11, 'verify', async (p, o) => { await p.addInitScript(() => { (window as any).__PP_VERIFY_PREVIEW = true; }); await inv(null)(p, o); await btn(p, 'Accept and verify my number').click(); }],
  [12, 'role', inv('role')], [13, 'profile', inv('profile', { suggested: 'Ananya' })],
  [14, 'assigned', inv('classes', { classes: [{ name: 'Beginners', days: [1, 3, 5], sessions: 3, age_min: 4, age_max: 6 }, { name: 'Intermediate', days: [2, 4], sessions: 2, age_min: 7, age_max: 10 }] })],
  [15, 'today', w6({})],
  [16, 'plan', plan('Plan')], [17, 'prep', plan('Make it your own')], [18, 'try', cls(p => CL.press(p, 'Try this today', 'try'))], [19, 'ideas', cls(p => CL.press(p, 'Explore Class Activities', 'ideas'))],
  [20, 'roadmap', cls(p => p.getByRole('button', { name: /Open →|Explore →/ }).first().click())],
  [21, 'classes', cls(CL.toClasses)], [22, 'class', cls(p => CL.toClass(p))],
  [23, 'cancel', cls(async p => { await CL.toClasses(p); await CL.press(p, /, Beginners,/); await p.getByRole('button', { name: /^(Today|Home)/ }).or(p.getByRole('tab', { name: /^(Today|Home)/ })).last().click(); await p.evaluate(() => history.replaceState(null, '', '?v6change')); await p.getByRole('button', { name: /^Classes/ }).or(p.getByRole('tab', { name: /^Classes/ })).last().click(); })],
  [24, 'attendance', plan('Attendance')],
  [25, 'students', stu(p => ST.tab(p, 'Students'))], [26, 'addstudents', stu(async p => { await ST.tab(p, 'Students'); await btn(p, /^(\+ )?Add students$/).click(); })],
  [27, 'student', stu(async (p, w) => { await ST.tab(p, 'Students'); await p.getByText(w.kids[0], { exact: true }).click(); })],
  [28, 'feedback', stu(p => ST.tab(p, 'Feedback'))],
  [29, 'review', stu(async p => { await ST.tab(p, 'Feedback'); await btn(p, 'Steady').click(); await btn(p, 'Preview message').click(); })],
  [30, 'sent', async (p, o) => ST.sendOne(p, ST.SUBJECTS[idx(o)], { size: o.size })],
  [31, 'library', async (p, o) => { const s = LOOK.SUBJECTS[idx(o)]; await LOOK.signIn(p, LOOK.account(s[0], s[2])); await LOOK.openLibrary(p); }],
  [32, 'kit', idn('kit')], [33, 'card', idn('card')], [34, 'qr', idn('qr')], [35, 'wa', idn('wa')], [36, 'brochure', idn('brochure')], [37, 'creative', idn('creative')], [38, 'share', idn('share')], [39, 'page', idn('page')],
  [40, 'growth', w6({}, /^Growth/)], [41, 'glance', w6({}, /^Growth/, /at a glance/i)], [42, 'observe', w6({}, /^Growth/, /schedule observations/)], [43, 'sim', w6({}, /^Growth/, /growth simulator/)], [44, 'opps', w6({}, /^Growth/, /expansion opportunities/)],
  [45, 'inbox', w6(ENQ, 'Menu', /Enquiries/)], [46, 'menu', w6({}, 'Menu')],
  [47, 'fees', w6({ tables: { fee_invoice_balances: [0, 1, 2].map(n => kid(n)), enrolment_pauses: [] } }, 'Menu', /Fees/)], [48, 'academy', w6(ACAD, 'Menu', /🏫 Academy/)], [49, 'settings', w6({}, 'Menu', /Settings/)], [50, 'notif', w6(ENQ, 'Notifications')],
  [51, 'par_update', async (p, o) => { await ST.sendOne(p, ST.SUBJECTS[idx(o)], { size: o.size }); await p.getByText('Parent Plus view', { exact: true }).click(); }],
  [52, 'par_open', guest()], [53, 'par_faq', guest('Ask a question')], [54, 'par_enq', guest('Enquire now')],
];
export async function reached(page: Page, id: string) { await page.getByTestId(`v6-${id}`).first().waitFor({ timeout: 15000 }); await page.waitForFunction(() => !document.querySelector('[data-testid=v6-loading]'), null, { timeout: 8000 }).catch(() => undefined); await btn(page, 'Dismiss notification').click({ timeout: 300 }).catch(() => undefined); await page.waitForTimeout(300); }

/** Words outside the phone, words cut by their own box, words over words, and sideways scrolling of the whole screen. */
export const layout = (page: Page) => page.evaluate(() => {
  const W = innerWidth, out: string[] = [], words: { t: string; r: DOMRect; host: Element | null }[] = [];
  const root = document.body, walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const shown = (e: Element) => { for (let x: Element | null = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < 0.05 || x.getAttribute('aria-hidden') === 'true') return false; } return true; };
  const sideways = (e: Element) => { for (let x: Element | null = e; x && x !== root; x = x.parentElement) { const s = getComputedStyle(x); if (/auto|scroll/.test(s.overflowX) && x.scrollWidth > x.clientWidth + 1 && !/auto|scroll/.test(s.overflowY === 'hidden' ? '' : s.overflowY)) return true; } return false; };
  while (walk.nextNode()) { const n = walk.currentNode, t = n.textContent!.trim(), e = n.parentElement!; if (!t || /^(SCRIPT|STYLE|NOSCRIPT|TITLE)$/.test(e.tagName) || !shown(e)) continue;
    const range = document.createRange(); range.selectNodeContents(n); const r = range.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    const rail = sideways(e);
    if (!rail && (r.left < -1 || r.right > W + 1)) out.push(`OUTSIDE ${Math.round(r.left)}..${Math.round(r.right)} "${t.slice(0, 40)}"`);
    let clipped = false; for (let x: Element | null = e; x && x !== root; x = x.parentElement) { const s = getComputedStyle(x), q = x.getBoundingClientRect(); if (/hidden|clip/.test(s.overflowX) && (r.right > q.right + 1.5 || r.left < q.left - 1.5) && !rail) { out.push(`CUT-SIDE "${t.slice(0, 40)}"`); clipped = true; break; } if (/hidden|clip/.test(s.overflowY) && !/auto|scroll/.test(s.overflowY) && (r.bottom > q.bottom + 3 || r.top < q.top - 3) && q.height > 0) { out.push(`CUT-HEIGHT "${t.slice(0, 40)}" by ${Math.round(Math.max(r.bottom - q.bottom, q.top - r.top))}`); clipped = true; break; } if (/auto|scroll/.test(s.overflowY)) break; }
    let host: Element | null = e; while (host && host !== root && !/auto|scroll/.test(getComputedStyle(host).overflowY)) host = host.parentElement;
    if (!rail && !clipped) words.push({ t, r, host }); }
  words.forEach((a, i) => words.slice(i + 1).forEach(b => { if (a.host !== b.host) return; const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top); if (x > 3 && y > 5) out.push(`OVER "${a.t.slice(0, 25)}" / "${b.t.slice(0, 25)}" ${Math.round(x)}x${Math.round(y)}`); }));
  for (const e of document.querySelectorAll('[data-testid=v6-body],html')) if (e.scrollWidth > e.clientWidth + 1) out.push(`SIDEWAYS ${e.getAttribute('data-testid') ?? 'page'} ${e.scrollWidth}>${e.clientWidth}`);
  for (const i of document.querySelectorAll<HTMLInputElement>('input,textarea')) if (shown(i) && i.tagName === 'INPUT' && i.scrollWidth > i.clientWidth + 2) out.push(`FIELD-CUT "${(i.value || i.placeholder).slice(0, 40)}"`);
  return [...new Set(out)];
});
/** Every control: its role, its name, how far it answers a tap, and whether the keyboard reaches it. */
export const controls = (page: Page) => page.evaluate(() => {
  const sel = 'button,a[href],input:not([type=hidden]),textarea,select,[role=button],[role=checkbox],[role=radio],[role=tab],[role=switch],[role=link],[role=slider]';
  return [...document.querySelectorAll<HTMLElement>(sel)].filter(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && s.visibility !== 'hidden' && !e.closest('[aria-hidden=true]'); }).map(e => {
    e.scrollIntoView({ block: 'center', inline: 'center' }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    const hit = (px: number, py: number) => { const h = document.elementFromPoint(px, py); return !!h && (e.contains(h) || (h.contains(e) && false)); };
    const run = (dx: number, dy: number) => { let n = 0; while (n < 400 && hit(x + dx * (n + 0.5), y + dy * (n + 0.5))) n += 0.5; return n; };
    const by = e.getAttribute('aria-labelledby'), id = e.id && document.querySelector(`label[for="${e.id}"]`);
    const name = (e.getAttribute('aria-label') || (by && document.getElementById(by)?.textContent) || id && (id as HTMLElement).textContent || (e as HTMLInputElement).labels?.[0]?.textContent || e.textContent || '').trim();
    return { role: e.getAttribute('role') ?? e.tagName.toLowerCase(), name: name.slice(0, 70), hint: (e as HTMLInputElement).placeholder ?? '', w: run(-1, 0) + run(1, 0), h: run(0, -1) + run(0, 1), tab: e.tabIndex, off: e.getAttribute('aria-disabled') === 'true' || (e as any).disabled === true, state: ['aria-checked', 'aria-pressed', 'aria-selected', 'aria-expanded', 'aria-current'].map(a => e.getAttribute(a) && `${a}=${e.getAttribute(a)}`).filter(Boolean).join() };
  });
});
export const extras = (page: Page) => page.evaluate(() => ({ h: [...document.querySelectorAll('h1,h2,h3,h4,[role=heading]')].map(e => `${e.getAttribute('aria-level') ?? e.tagName}:${e.textContent!.slice(0, 40)}`), live: [...document.querySelectorAll('[aria-live],[role=alert],[role=status]')].map(e => e.textContent!.slice(0, 60)), lang: document.documentElement.lang, title: document.title, zoom: document.querySelector('meta[name=viewport]')?.getAttribute('content') }));
export async function axe(page: Page) { await page.evaluate(AXE); return page.evaluate(async () => { const r = await (window as any).axe.run(document, { resultTypes: ['violations', 'incomplete'] }); const f = (l: any[]) => l.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, at: v.nodes.slice(0, 6).map((x: any) => `${(document.querySelector(x.target[0]) as HTMLElement | null)?.textContent?.slice(0, 40) || x.html.slice(0, 90)} ${x.any?.[0]?.data?.contrastRatio ? `(${x.any[0].data.contrastRatio} ${x.any[0].data.fgColor}/${x.any[0].data.bgColor} ${x.any[0].data.fontSize})` : ''}`) })); return { bad: f(r.violations), maybe: f(r.incomplete).map(v => `${v.id}:${v.n}`) }; }); }
