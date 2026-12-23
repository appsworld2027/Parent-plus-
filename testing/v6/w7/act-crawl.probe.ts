// Lane ACT: opens a screen, lists every control, taps each one in a fresh visit and records what happens. SCREENS picks them, ON=real|fixture.
import { test, type Browser, type Page } from '@playwright/test';
import { appendFileSync } from 'node:fs';
import { open as fixture, week, at } from '../classesFixture';
import { DIR, home, state, visit, walk } from './act';
import { watch } from './real';
const REAL = process.env.ON !== 'fixture', OUT = `${DIR}crawl-${REAL ? 'real' : 'fixture'}.jsonl`;
export const WAYS: Record<string, string[]> = {
  today: [], personalise: ['Personalize your Profile'], library: ['Personalize your Profile', 'Browse the full library'], page: ['View Your Profile'], ideas: ['Explore Class Activities'], try: ['Try this today'],
  plan: ['Next class, open plan'], prep: ['Next class, open plan', 'Make it your own'], roadmap: ['Creativity awaits|Week 1 of 4'], addstudents: ['Add Students'], b_schedule: ['Add a Batch'],
  b_schedule_photo: ['Add a Batch', '📷'], b_schedule_text: ['Add a Batch', '⌨'], b_schedule_manual: ['Add a Batch', '✋|☝|Manual|~Manual'],
  classes: ['tab:Classes'], class: ['tab:Classes', '>Open'], attendance: ['tab:Classes', '>Open', 'Attendance'], students: ['tab:Students'], student: ['tab:Students', 'Aarav'], feedback: ['tab:Feedback'],
  feedback_type: ['tab:Feedback', 'Type'], feedback_voice: ['tab:Feedback', 'Voice'], review_form: ['tab:Feedback', 'Focus', 'Preview message'], menu: ['=Menu'], notif: ['=Notifications'], growth: ['Growth Expand|GrowthExpand'], glance: ['Growth Expand|GrowthExpand', 'At a glance'],
  observe: ['Growth Expand|GrowthExpand', 'Smart schedule'], sim: ['Growth Expand|GrowthExpand', 'Business growth'], opps: ['Growth Expand|GrowthExpand', 'Business expansion'], kit: ['=Menu', 'Marketing kit'], card: ['=Menu', 'Marketing kit', '🪪|Digital card'], qr: ['=Menu', 'Marketing kit', '▦|QR code'],
  wa: ['=Menu', 'Marketing kit', '💬|WhatsApp kit'], brochure: ['=Menu', 'Marketing kit', '📄|Brochure'], creative: ['=Menu', 'Marketing kit', '🖼|Poster'], share: ['View Your Profile', 'Share it'], inbox: ['=Menu', 'Enquiries'], fees: ['=Menu', 'Fees'], academy: ['=Menu', 'Academy'],
  settings: ['=Menu', 'Settings'], settings_reminders: ['=Menu', 'Settings', 'Notifications'], settings_support: ['=Menu', 'Settings', 'Support'], settings_privacy: ['=Menu', 'Settings', 'Privacy'],
};
const LEAVE = /^(Sign out|Approve and send|Add these students|Publish|Unpublish|Confirm .* paid|Start class|End class|Approve and send all|Use this course|Delete|Request|Send )/;
const LIST = 'button,[role=button],[role=checkbox],[role=radio],[role=tab],[role=switch],[role=link],a[href],input:not([type=hidden]),textarea,[role=slider]';
const controls = (page: Page) => page.evaluate(q => [...document.querySelectorAll<HTMLElement>(q)].map((e, i) => { const r = e.getBoundingClientRect(); return { i, name: (e.getAttribute('aria-label') || (e.innerText || '').replace(/\s+/g, ' ').trim() || (e as HTMLInputElement).placeholder || e.tagName).slice(0, 90), tag: e.tagName, role: e.getAttribute('role') ?? '', off: e.getAttribute('aria-disabled') === 'true' || (e as HTMLButtonElement).disabled === true, w: Math.round(r.width), h: Math.round(r.height), on: e.getAttribute('aria-checked') ?? e.getAttribute('aria-selected') ?? e.getAttribute('aria-pressed') ?? '' }; }).filter(c => c.w > 0 && c.h > 0), LIST);
let kept: Page | null = null; // on the real services a fresh visit is a reload
async function start(browser: Browser): Promise<Page> {
  if (REAL) { if (!kept || kept.isClosed()) kept = await visit(browser); kept.removeAllListeners(); await home(kept); return kept; }
  const c = await browser.newContext({ viewport: { width: 390, height: 812 }, permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage(); await fixture(p, { data: week(), now: at('2026-12-21', process.env.AT ?? '13:50') }); await p.waitForTimeout(350); return p;
}
async function go(page: Page, name: string) {
  for (const s of WAYS[name]) { const any = s.split('|'); for (const [n, one] of any.entries()) try { await walk(page, one.startsWith('>') ? [one.slice(1)] : [one]); break; } catch (e) { if (n === any.length - 1) throw e; } }
  await page.waitForTimeout(500);
}
for (const name of (process.env.SCREENS ?? 'today').split(',')) test(`crawl ${name}`, async ({ browser }) => {
  test.setTimeout(280_000);
  let page = await start(browser); await go(page, name); const before = await state(page), list = await controls(page); await page.screenshot({ path: `${DIR}at-${name}.png`, fullPage: false });
  const put = (o: object) => appendFileSync(OUT, JSON.stringify({ screen: name, ...o }) + '\n');
  put({ arrive: before.route, words: before.words.slice(0, 1500), controls: list }); console.log(`# ${name} [${before.route}] ${list.length} controls`); if (!REAL) await page.context().close();
  let ready = false;
  const barAt = list.findIndex(c => /Today$/.test(c.name) && list.some(d => /Classes$/.test(d.name))), tab = Object.keys(WAYS).indexOf(name) % 4;
  for (const c of list) {
    if (LEAVE.test(c.name)) { console.log(`  - ${c.name}: by hand`); put({ tap: c.name, by: 'hand' }); continue; }
    if (barAt >= 0 && /^(🏠|📅|👥|💬) ?(Today|Classes|Students|Feedback)$/.test(c.name) && !c.name.endsWith(['Today', 'Classes', 'Students', 'Feedback'][tab])) continue;
    // A new visit, unless the last tap left this screen with exactly the controls it had.
    const same = ready && !page.isClosed() && (await controls(page)).map(x => x.name).join() === list.map(x => x.name).join(); if (!same) page = await start(browser); else page.removeAllListeners(); const log = watch(page), extra: string[] = []; page.context().on('page', p => extra.push('new window ' + p.url())); page.on('request', r => { if (r.isNavigationRequest() && r.frame() === page.mainFrame()) extra.push('leaves to ' + r.url()); }); page.on('filechooser', () => extra.push('file chooser')); page.on('download', d => extra.push('download ' + d.suggestedFilename()));
    try {
      if (!same) await go(page, name); const was = await state(page), ctl = page.locator(LIST).nth(c.i), marks = await controls(page), shot0 = await page.screenshot(); extra.length = 0; log.length = 0;
      await ctl.click({ timeout: 2500 }); await page.waitForTimeout(250); const quick = await state(page); await page.waitForTimeout(700); const now = await state(page), after = await controls(page), shot1 = await page.screenshot();
      const news = [...new Set([...quick.words.split(' | '), ...now.words.split(' | ')])].filter(w => !was.words.split(' | ').includes(w)).join(' / ').slice(0, 260);
      const marked = JSON.stringify(marks.map(m => m.on)) !== JSON.stringify(after.map(m => m.on)), seen = !shot0.equals(shot1), focus = await page.evaluate(() => /INPUT|TEXTAREA/.test(document.activeElement?.tagName ?? ''));
      let back = ''; if (now.route !== was.route) { const n = c.name.replace(/[^A-Za-z0-9]+/g, '-').slice(0, 30); if (now.route === 'EARLIER') await page.screenshot({ path: `${DIR}old-${name}-${n}.png` });
        const bk = page.getByRole('button', { name: /^(Back|Go back)$/ }).first(); if (await bk.count()) { await bk.click({ timeout: 2000 }).catch(() => undefined); await page.waitForTimeout(600); const b2 = await state(page); back = `${b2.route}${b2.words.replace(/\d+ s\b/g, '') === was.words.replace(/\d+ s\b/g, '') ? '' : ' (differs)'}`; } else back = 'no Back'; }
      const dead = now.route === was.route && !news && !marked && !seen && !extra.length && !focus;
      ready = !extra.length && (now.route === was.route || (/^v6-/.test(back) && !back.includes('differs')));
      put({ tap: c.name, i: c.i, off: c.off, size: [c.w, c.h], from: was.route, to: now.route, back, news, marked, seen, focus, extra, errors: log, dead });
      console.log(`  ${dead ? 'DEAD ' : ''}${c.name.slice(0, 44)} → ${now.route === was.route ? '' : now.route}${back ? ` ⟲ ${back}` : ''}${news && now.route === was.route ? ` "${news.slice(0, 90)}"` : ''}${marked ? ' mark' : ''}${extra.length ? ' ' + extra.join(',').slice(0, 90) : ''}${log.length ? ' E:' + log[0].slice(0, 80) : ''}`);
    } catch (e) { ready = false; console.log(`  !! ${c.name}: ${String(e).split('\n')[0].slice(0, 120)}`); put({ tap: c.name, failed: String(e).slice(0, 200) }); }
    if (!REAL && !ready) await page.context().close();
    if (REAL) for (const p of page.context().pages()) if (p !== page) await p.close();
  }
  if (!page.isClosed()) await page.context().close();
});
