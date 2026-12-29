// The identity screens (V6-SCR-32 to 39): a signed-in fictional coach with three batches, a saved page draft and 24 fictional children, on a
// fictional transport that mirrors the coach-page RPCs' wire shape. The app is served on a fictional https address, because a QR code is only
// ever made for an https page link.
import { expect, type Browser, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { differences, measure, prototype } from './compare';

export const PHONE_OWN = ['9:41', '▂▄▆ ᯤ ▮'];
export const HOST = 'coach.example.test';
export const SUBJECTS = [
  { id: 'drawing', proto: 'drawing', coach: 'Ananya', gender: 'F', area: 'Indiranagar, Bengaluru', age: '5 – 12 years', ages: ['5–7', '8–10', '11+'] },
  { id: 'phonetics', proto: 'phonetics', coach: 'Neha', gender: 'F', area: 'Neha’s home studio, Pune', age: '4 – 8 years', ages: ['4–5', '6–7', '7–8'] },
  { id: 'gymnastics', proto: 'gym', coach: 'Arjun', gender: 'M', area: 'Sports hall, Koramangala', age: '4 – 10 years', ages: ['4–6', '7–8', '9–10'] },
  { id: 'football', proto: 'football', coach: 'Rahul', gender: 'M', area: 'Navi Mumbai', age: '5 – 12 years', ages: ['5–7', '8–10', '11–12'] },
] as const;
export type Subject = (typeof SUBJECTS)[number];
export type Fake = { live?: boolean; /** The server says that it made the address from the coach's own name (candidate 202612254120). */ addressMade?: boolean; /** "What kids and parents call you". */ callName?: string; /** The coach's name in the app, where it is another than the one on the page. */ accountName?: string; /** The first child's name. */ childName?: string; /** Fields the database took off the public page. */ removed?: string[]; noDetails?: boolean; role?: 'coach'; failPage?: boolean; failNames?: boolean; size?: 'S' | 'M' | 'L'; noGender?: boolean; noClasses?: boolean; /** How many children there are; 24 when left out. */ children?: number; /** The index of a class the coach took off the page. */ leftOff?: number; /** Candidate 202612232000 is not applied: batches have no page_left_off column. */ noLeftOffColumn?: boolean; /** Words the coach typed earlier, on their saved page. */ values?: Record<string, string>; /** The server left the page address out of what guests read (it named a child). */ addressDropped?: boolean; /** Taking a class off the page fails. */ failLeaveOff?: boolean };
export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
export const calls = (page: Page) => page.evaluate(() => (window as any).__rpc as { name: string; body: any }[]);

const at = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`).toISOString();

export async function open(page: Page, who: Subject = SUBJECTS[0], fake: Fake = {}) {
  await page.clock.setFixedTime(new Date(at('2026-12-23', '13:50')));
  const server = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:18082'; // the dev server refuses another origin, so the forwarded request names its own
  await page.route(`https://${HOST}/**`, async route => {
    const headers = { ...route.request().headers() }; delete headers.origin; delete headers.referer;
    // A test may end while the page still asks for a file: only that is no failure. Every other error still is.
    try { await route.fulfill({ response: await route.fetch({ url: route.request().url().replace(`https://${HOST}`, server), headers, maxRetries: route.request().method() === 'GET' ? 2 : 0 /* only for a kept-open connection that the dev server had closed (ECONNRESET); a wrong answer is never asked again */ }) }); }
    catch (e) { if (!/Test ended|has been disposed|has been closed/.test(String(e))) throw e; }
  });
  // The dev server's live-reload client reloads the page at every on-demand file when its socket cannot connect, and this address has none: keep the socket open.
  await page.routeWebSocket(new RegExp(`^wss://${HOST}/`), () => undefined);
  await backend(page, { academy: true });
  const batches = fake.noClasses ? [] : ['Beginners', 'Intermediate', 'Advanced'].map((n, i) => ({ id: `b${i + 1}`, name: `${n} · Ages ${who.ages[i]}`, archived_at: null, show_on_page: false, page_seats: null, ...(fake.noLeftOffColumn ? {} : { page_left_off: fake.leftOff === i }) }));
  const days = ['2026-12-21', '2026-12-25', '2026-12-28', '2026-12-30'];
  const sessions = batches.flatMap((b, i) => days.map((d, n) => ({ id: `s${i}${n}`, batch_id: b.id, starts_at: at(d, `${16 + i}:00`), ends_at: at(d, `${17 + i}:00`), status: 'scheduled' })));
  const students = Array.from({ length: fake.children ?? 24 }, (_, i) => ({ id: `k${i}`, name: i === 0 && fake.childName ? fake.childName : `Fictional Child ${String.fromCharCode(65 + i)}`, archived_at: null }));
  await page.addInitScript(([who, fake, batches, sessions, students]) => {
    (window as any).__rpc = [];
    const read = (key: string, start: unknown) => JSON.parse(sessionStorage.getItem(key) ?? JSON.stringify(start));
    const keep = (key: string, value: unknown) => sessionStorage.setItem(key, JSON.stringify(value));
    const slug = `${who.coach}-${who.proto === 'gym' ? 'gymnastics' : who.proto}`.toLowerCase();
    const token = 'ab'.repeat(32);
    const start = { status: fake.live ? 'shared' : 'off', values: { activity: '', about: '', age_group: fake.noDetails ? '' : who.age, area: fake.noDetails ? '' : who.area, price_note: '', ...fake.values }, shown: [] as string[] };
    const inner = window.fetch.bind(window);
    window.fetch = async (input: any, init?: any) => {
      const url = new URL(typeof input === 'string' ? input : input.url ?? String(input), location.origin), path = url.pathname;
      if (!url.hostname.endsWith('.supabase.co')) return inner(input, init);
      const reply = (body: unknown, status = 200, extra: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...extra } });
      const body = init?.body ? JSON.parse(String(init.body)) : {}, state = read('__v6_identity', start);
      const rpc = /\/rpc\/(get_my_coach_page|save_coach_page|publish_coach_page|unpublish_coach_page|public_coach_page_v2|set_batch_on_page)$/.exec(path)?.[1];
      if (rpc) {
        (window as any).__rpc.push({ name: rpc, body });
        const mine = () => ({ eligible: true, ...(fake.addressMade !== undefined && { address_made: fake.addressMade, published: state.status === 'shared' ? { slug } : null }), status: state.status, token: state.status === 'shared' ? token : null, values: state.values,
          v2: { slug, experience: '', qualifications: '', philosophy: '', teaching_modes: ['offline'], programmes: [], contact_channels: [] }, removed: (state.published ? [] : fake.removed ?? []).map((field: string) => ({ field, reason: 'Do not name children.' })) });
        const shown = batches.filter(b => state.status === 'shared' && (fake.live || state.shown.includes(b.id)));
        if (rpc === 'get_my_coach_page') return fake.failPage ? reply({ message: 'Fictional failure' }, 500) : reply(mine());
        if (rpc === 'public_coach_page_v2') return reply(state.status !== 'shared' ? null : { coach_name: who.coach, ...state.values, activity: state.values.activity || 'Classes', experience: '', qualifications: '', philosophy: '', teaching_modes: ['offline'], programmes: [], contact_channels: [], slug: fake.addressDropped ? null : slug, photo_path: null, theme_key: null, pack: 'general',
          timings: shown.flatMap(b => ['Mon', 'Wed', 'Fri'].map(day => ({ label: b.name, day, time: `${15 + Number(b.id.slice(1))}:00`, minutes: 60, seats: null }))) });
        if (rpc === 'set_batch_on_page' && fake.failLeaveOff && !body.p_show) return reply({ message: 'Fictional failure' }, 500);
        if (rpc === 'save_coach_page') state.values = { activity: body.p_activity, about: body.p_about, age_group: body.p_age_group, area: body.p_area, price_note: body.p_price_note };
        if (rpc === 'set_batch_on_page') { state.shown.push(body.p_batch); const b = batches.find(x => x.id === body.p_batch)!; if ('page_left_off' in b) { if (body.p_show) b.page_left_off = false; else if (b.show_on_page) b.page_left_off = true; } b.show_on_page = body.p_show; }
        if (rpc === 'publish_coach_page') { state.status = 'shared'; state.published = true; }
        if (rpc === 'unpublish_coach_page') state.status = 'off';
        keep('__v6_identity', state);
        return reply(rpc === 'set_batch_on_page' ? null : mine());
      }
      if (path.endsWith('/rpc/v6_page_extra')) return reply({ name: who.coach, called: false, subject: who.id, gender: fake.noGender ? null : who.gender, look: {}, classes: [] }); // whose page it is, as the server says it
      const table = path.split('/rest/v1/')[1];
      if (table === 'batches' && fake.noLeftOffColumn && url.searchParams.get('select')?.includes('page_left_off')) { (window as any).__rpc.push({ name: 'refused', body: url.search }); return reply({ code: '42703', message: 'column does not exist' }, 400); }
      if (table === 'coach_profile') return reply({ gender: fake.noGender ? null : who.gender, expertise: [who.id], call_name: fake.callName ?? (fake.accountName ?? who.coach).split(' ')[0] });
      if (table === 'profiles') return reply({ display_name: fake.accountName ?? who.coach });
      if (table === 'coach_look') return reply({ size_id: `size:${fake.size ?? 'M'}` });
      if (table === 'students' && fake.failNames && url.searchParams.get('select') === 'name') return reply({ message: 'Fictional failure' }, 500);
      const tables: Record<string, unknown[]> = { batches, class_sessions: sessions, students,
        enrolments: batches.length ? students.map((k, i) => ({ batch_id: batches[i % 3].id, student_id: k.id, ends_on: null })) : [],
        batch_teaching_paths: [{ batch_id: 'b1', created_at: '2026-12-21T03:30:00.000Z' }], voice_drafts: [], class_runs: [], observations: [], attendance: [], coach_persona: [{ prefs: {} }] };
      if (table && table in tables) {
        const rows = tables[table], single = String(new Headers(init?.headers).get('accept')).includes('vnd.pgrst.object');
        return reply(single ? rows[0] ?? null : rows, 200, { 'content-range': `0-${Math.max(0, rows.length - 1)}/${rows.length}` });
      }
      return inner(input, init);
    };
  }, [who, fake, batches, sessions, students] as const);
  let loads = 0; page.on('domcontentloaded', () => { loads++; }); // not 'framenavigated': an entry of the browser's history (Back) counts there too
  await page.goto(`https://${HOST}/`);
  await button(page, 'I already have an account').click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await button(page, 'Sign in').click();
  await expect(page.getByTestId('v6-today')).toBeVisible();
  expect(loads, 'the page never reloads by itself').toBe(1);
  await button(page, 'Dismiss notification').click({ timeout: 3000 }).catch(() => undefined);
}

export type ScreenName = 'page' | 'kit' | 'card' | 'qr' | 'wa' | 'brochure' | 'creative' | 'share' | 'published' | 'pubshare' | 'par_faq' | 'par_enq';
export const FROM_KIT: Record<string, RegExp> = { card: /^Digital card/, qr: /^QR code/, wa: /^WhatsApp kit/, brochure: /^Brochure/, creative: /^Poster/, share: /^⤴ Create & share$/ };
/** Reaches a screen the way a coach does: from Today. */
export async function go(page: Page, screen: ScreenName) {
  if (screen === 'published' || screen === 'pubshare') { await go(page, 'page'); await button(page, screen === 'published' ? 'Publish my page' : 'Share').click(); }
  else if (screen === 'par_faq' || screen === 'par_enq') { await go(page, 'page'); await button(page, screen === 'par_faq' ? 'Ask a question' : 'Enquire now').click(); }
  else if (screen === 'page') await button(page, 'View Your Profile').click();
  else {
    await page.getByRole('button', { name: /Marketing kit/ }).click();
    await expect(page.getByTestId('v6-kit')).toBeVisible();
    if (screen !== 'kit') await page.getByRole('button', { name: FROM_KIT[screen] }).click();
  }
  await expect(page.getByTestId(`v6-${screen}`)).toBeVisible();
  await expect(page.getByTestId('v6-loading')).toHaveCount(0);
}

/** The prototype's screen, with only its sample words replaced by what this data makes true: the app's own address, "Studio" (the only venue word a
 *  coach's facts support; as in page-ready.spec.ts) and the review-only SAMPLE label. */
async function v6Screen(browser: Browser, who: Subject, screen: ScreenName, live = false) {
  const v6 = await prototype(browser, screen, { state: `S.exp='${who.proto}';S.theme=0;S.pal=0;S.teach=null;S.sessions=parseWeek(E().sample);S.f.pub=${live}`, ms: 3600 });
  await v6.evaluate(host => {
    document.querySelectorAll('#p1 .sim,#p1 .frb').forEach(e => e.remove());
    for (const e of document.querySelectorAll('#p1 .brw span,#p1 .nx .m')) e.textContent = e.textContent!.replace('coachplus.in/coach', `${host}/c`);
    for (const e of document.querySelectorAll('#p1 .shp span')) if (e.textContent === 'coachplus.in') e.textContent = host;
    const where = document.querySelectorAll('#p1 .facts div')[1]; if (where) where.childNodes[2].textContent = 'Studio';
    document.querySelectorAll('#p1 .chip').forEach(e => { if (/admissions open/.test(e.textContent!)) e.remove(); }); // nothing records it, so no poster says it (QA-DEF-13442)
  }, HOST);
  return v6;
}
export async function compare(page: Page, browser: Browser, who: Subject, screen: ScreenName, out: (name: string) => string, live = false) {
  const v6 = await v6Screen(browser, who, screen, live);
  // V6 promises supervision on mats for the coach; nobody checked it, so parents are not told it (QA-DEF-13434).
  await v6.evaluate(() => document.querySelectorAll('#p1 .m').forEach(e => { if (e.textContent!.startsWith('🛡')) e.remove(); }));
  if (screen === 'pubshare') { await v6.evaluate(() => { document.querySelector('#p1 .shp .tm')!.textContent = '\u00a0'; }); await page.getByTestId('v6-chat-time').evaluate(e => { e.textContent = '\u00a0'; }); } // the phone's own clock is left out of every comparison, and this preview draws one
  await page.mouse.move(0, 0); await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); return document.fonts.ready; });
  await v6.locator('#p1').screenshot({ path: out(`${screen}-${who.id}-v6.png`) }); await page.screenshot({ path: out(`${screen}-${who.id}-app.png`) });
  const diff = differences(await measure(v6, '#p1'), await measure(page, `[data-testid=v6-${screen}]`), PHONE_OWN);
  await v6.close();
  return diff;
}
/** Words that run past either edge of the phone. */
export const cutOff = (page: Page, screen: ScreenName) => page.getByTestId(`v6-${screen}`).evaluate(root => {
  const bad: string[] = [], walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), wide = window.innerWidth;
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement!; if (el.closest('[data-testid=v6-toast]')) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    for (const r of range.getClientRects()) if (r.width && (r.left < -0.5 || r.right > wide + 0.5)) bad.push(n.textContent!);
  }
  return bad;
});
/** Safari's rule, made strict: copying, the share sheet and a new tab work only while the tap itself is being answered, never after a wait (C1). */
export const likeSafari = (page: Page) => page.addInitScript(() => {
  const w = window as any; let tap = false; w.__did = []; window.addEventListener('click', () => { tap = true; setTimeout(() => { tap = false; }, 0); }, true);
  const only = (name: string) => async (x: any) => { if (!tap) throw new DOMException('not in the tap', 'NotAllowedError'); w.__did.push(`${name} ${x?.files ? x.files.map((f: File) => f.name).join('+') : typeof x === 'string' ? x : x.url}`); };
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: only('copy') }, configurable: true }); Object.defineProperty(navigator, 'share', { value: only('share'), configurable: true }); Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
});
export const slowly = (page: Page) => page.evaluate(() => { const next = window.fetch.bind(window); window.fetch = async (...a) => { await new Promise(r => setTimeout(r, 300)); return next(...a); }; });
