// P303-B: V6-R-19 what a returning coach reads first; V6-R-18 the rhythm card.
import { test, type Page } from '@playwright/test';
import { again, b, check, clock, enter, one, phone, put, shot, sql, words, type Facts } from './b-kit';
const NEXT: [string, number, string?][] = [['2026-12-25 16:00', 60], ['2026-12-28 16:00', 60]];
const SAFE = /Everything is safe|We kept it all\s*safe|Nothing was deleted/i, BLAME = /miss|lost|broke|behind|streak|only \d|\b0 weeks|\b0 of|zero|fail|late\b|sorry|gap|start over|again from/i;
/** Every text and button of the page body with its height on the page, top to bottom. */
const inOrder = (p: Page) => p.evaluate(() => { const body = document.querySelector('[data-testid=v6-body]')!; const top = (e: Element) => Math.round(e.getBoundingClientRect().top); const btn = [...body.querySelectorAll('button,[role=button]')].map(e => ({ y: top(e), t: (e as HTMLElement).innerText.replace(/\s+/g, ' ').slice(0, 60) })); const txt = [...body.querySelectorAll('*')].filter(e => !e.children.length && e.textContent?.trim()).map(e => ({ y: top(e), t: e.textContent!.trim() })); return { btn, txt }; });
test('returning', async ({ browser }) => {
  for (const [tag, name, subject, cls] of [['b-rg', 'Kavya Menon', 'gymnastics', 'Rollers'], ['b-rp', 'Farah Khan', 'phonetics', 'Early sounds']] as const) {
    const o = one(tag, name, subject, cls, ['Neel Test', 'Ira Test'], 'F', 5), p = await phone(browser); await clock(p); let first = true;
    for (const [id, away, extra] of [['7', '2026-12-17 09:00', {}], ['30', '2026-11-24 09:00', {}], ['30-no-dates', '2026-11-24 09:00', { dates: [] }], ['40-children-only', '2026-11-14 09:00', { classes: false }], ['30-class-just-over', '2026-11-24 09:00', { dates: [...NEXT, ['2026-12-24 14:30', 60]] }], ['30-draft-waits', '2026-11-24 09:00', { drafts: ['Rolled neatly today.'] }]] as [string, string, Facts][]) {
      put(o, { course: true, dates: NEXT, away, ...extra }); const w = first ? await enter(p, o.email) : await again(p); first = false; const x = await inOrder(p), safe = x.txt.filter(t => /safe|again/i.test(t.t)).map(t => t.y).sort((a, c) => a - c)[0] ?? 9999, ask = Math.min(...x.btn.map(t => t.y));
      check(`R19 ${subject} ${id}`, SAFE.test(w) && safe < ask && !BLAME.test(w), { safeAt: safe, firstButtonAt: ask, firstButton: x.btn.sort((a, c) => a.y - c.y)[0]?.t, blame: w.match(BLAME)?.[0], w: w.slice(50, 460) }); await shot(p, `r19-${subject}-${id}`);
      if (id === '30-no-dates' || id === '40-children-only') { await b(p, /Pick up|Tell us when you teach|Turn/i).first().click(); await p.waitForTimeout(1200); check(`R19 ${subject} ${id} pick up leads somewhere true`, true, (await words(p)).slice(0, 300)); await shot(p, `r19-${subject}-${id}-tap`); }
    }
    // Remind me later, my schedule changed.
    put(o, { course: true, dates: NEXT, away: '2026-11-10 09:00' }); await again(p); await b(p, /Remind me later/).click(); await p.waitForTimeout(900); const n = await words(p); await b(p, /Today$/).last().click(); await p.waitForTimeout(900); const t1 = await words(p), t2 = await again(p); check(`R19 ${subject} later: asks again next time`, /Pick up with your next class/.test(n) && !/No rush/.test(t1) && /No rush/.test(t2), { n: n.slice(0, 160), t1: t1.slice(50, 200), t2: t2.slice(50, 130) });
  }
});
test('rhythm', async ({ browser }) => {
  const o = one('b-rh', 'Dev Anand', 'music', 'Keyboard', ['Neel Test', 'Ira Test'], 'M', 9), p = await phone(browser); await clock(p); let first = true;
  const past = ['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21'].map(d => `${d} 16:00`), all = (st: Record<number, string> = {}): [string, number, string?][] => [...past.map((d, i): [string, number, string?] => [d, 60, st[i] ?? 'scheduled']), ...NEXT, ['2026-12-23 16:00', 60]];
  const see = async (id: string, f: Facts, weeks: number | null, wk?: string) => { put(o, { course: true, ...f }); const w = first ? await enter(p, o.email) : await again(p); first = false; const m = w.match(/🔥 (\d+) weeks?[^|]*/), n = m ? +m[1] : null; check(`R18 ${id}`, n === weeks && !BLAME.test(w) && (!wk || w.includes(wk)), { want: [weeks, wk], card: w.match(/YOUR TEACHING RHYTHM.{0,120}/i)?.[0] ?? 'no card', blame: w.match(BLAME)?.[0] }); await shot(p, `r18-${id}`); };
  await see('4-taught', { dates: all(), marks: past }, 4, '2 of 3 this week');
  await see('3-taught-1-not', { dates: all(), marks: past.slice(1) }, 3);
  await see('a-missed-week', { dates: all(), marks: [past[0], past[1], past[3]] }, null);
  await see('a-cancelled-week', { dates: all({ 2: 'cancelled' }), marks: [past[0], past[1], past[3]] }, null);
  await see('none-taught', { dates: all() }, null);
  await see('last-three-this-not-yet', { dates: [...all().slice(0, 3), ['2026-12-25 16:00', 60]], marks: past.slice(0, 3) }, 3);
  await see('this-week-cancelled', { dates: [...all().slice(0, 3), [past[3], 60, 'cancelled'], ['2026-12-28 16:00', 60]], marks: past.slice(0, 3) }, 3);
  // The praise after a class says the week's own number.
  put(o, { course: true, dates: [...all({ 3: 'cancelled' }), ['2026-12-24 14:30', 60]] }); const w = await again(p); check('R18 after a class, one cancelled', /That.s 2 this/.test(w.replace(/ \| /g, ' ')) && !BLAME.test(w), w.slice(40, 300));
});
