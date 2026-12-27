// W7 round 2, lane STA: every sheet of the first half: how it looks, the order of its buttons, the ways it closes, and that closing sends nothing.
import { appendFileSync, mkdirSync } from 'node:fs';
import { test, type Page } from '@playwright/test';
import { KIDS, open, press, sent, toClass, toClasses, week } from '../classesFixture';
const OUT = `${process.env.W7_SHOTS ?? 'test-results/sta/'}`; mkdirSync(OUT, { recursive: true });
const say = (o: object) => { appendFileSync(`${OUT}sheets.jsonl`, JSON.stringify(o) + '\n'); };
const WRITES = ['cancel_class', 'move_class', 'send_batch_announcement', 'save_class_session', 'publish_teaching_path_versioned', 'correct_class_attendance', 'save_session_plan'];
const writes = async (p: Page) => (await Promise.all(WRITES.map(async w => `${w}:${(await sent(p, w)).length}`))).join(' ');
const look = (p: Page) => p.evaluate(() => { const s = document.querySelector('[data-testid=v6-sheet]') as HTMLElement | null; if (!s) return null; const r = s.getBoundingClientRect(), c = getComputedStyle(s), dim = getComputedStyle(s.parentElement!);
  return { top: r.top, left: r.left, w: r.width, bottom: r.bottom, radius: c.borderTopLeftRadius, bg: c.backgroundColor, line: c.borderTopColor, dim: dim.backgroundColor, name: s.getAttribute('aria-label'), focus: document.activeElement?.getAttribute('role') + ':' + (document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent || '').slice(0, 30), words: s.innerText.replace(/\s*\n\s*/g, ' | '), buttons: [...s.querySelectorAll('[role=button],button')].map(b => `${b.textContent}${b.getAttribute('aria-disabled') === 'true' || (b as any).disabled ? ' (off)' : ''}`) }; });
const today = async (p: Page) => { await open(p); };
const pick = async (p: Page, data = week()) => { await open(p, { data }); await toClasses(p); await press(p, /, Beginners,/); };
const roadmap = async (p: Page) => { await open(p, { data: { ...week(), batch_teaching_paths: [] } }); await press(p, /Open →|Explore →/, 'roadmap'); };
const cancelled = () => { const d = week(); Object.assign(d.class_sessions.find(s => s.id === 'mon1'), { status: 'cancelled', cancel_reason: 'Hall is closed', notice_state: 'not_sent' }); return d; };
const marked = async (p: Page) => { const d = week(); d.attendance = KIDS.drawing.map((_, i) => ({ student_id: `k${i}`, session_id: 'mon1', status: 'present' })); d.class_sessions.find(s => s.id === 'mon1').attendance_revision = 1; await open(p, { data: d }); await toClass(p); await p.getByText('Attendance', { exact: true }).click(); await p.getByTestId('v6-attendance').waitFor(); };
const SHEETS: [string, (p: Page) => Promise<unknown>, (p: Page) => Promise<unknown>][] = [
  ['broadcast', pick, p => press(p, /^Send broadcast message/)], ['cancel', pick, p => press(p, /^Cancel the class/)], ['move', pick, p => press(p, /^Reschedule/)],
  ['tell', p => pick(p, cancelled()), p => press(p, /^Tell parents/)], ['restore', p => pick(p, cancelled()), p => press(p, /^Put the class back/)],
  ['course', roadmap, p => press(p, 'Use this course')],
  ['correct', marked, async p => { await p.getByRole('group', { name: 'Kabir', exact: true }).getByRole('button', { name: 'Absent' }).click(); await press(p, 'Done'); }],
  ['leave', async p => { await open(p); await toClass(p); await p.getByText('Make it your own', { exact: true }).click(); await p.getByTestId('v6-prep').waitFor(); await p.getByRole('textbox').first().fill('Paint with sponges'); }, p => press(p, 'Back')],
];
void today;
for (const [name, start, show] of SHEETS) test(`sheet ${name}`, async ({ page }) => {
  const out: any = { name }, there = async () => (await page.getByTestId('v6-sheet').count()) > 0;
  await start(page); const at = () => page.evaluate(() => document.querySelector('[data-testid^=v6-]')?.getAttribute('data-testid')); out.before = await at();
  await show(page); await page.getByTestId('v6-sheet').waitFor(); await page.waitForTimeout(500); out.look = await look(page); await page.screenshot({ path: `${OUT}sheet-${name}.png` });
  await page.mouse.click(195, 30); await page.waitForTimeout(500); out.outside = !(await there()); if (!(await there())) { await show(page); await page.waitForTimeout(400); if (!(await there())) { await start(page); await show(page); await page.waitForTimeout(400); } }
  await page.keyboard.press('Escape'); await page.waitForTimeout(500); out.escape = !(await there()); if (!(await there())) { await show(page); await page.waitForTimeout(400); }
  const no = page.getByTestId('v6-sheet').getByRole('button').last(); out.noText = await no.textContent(); await no.click(); await page.waitForTimeout(500); out.no = !(await there()); out.after = await at(); out.writes = await writes(page); out.focusAfter = await page.evaluate(() => document.activeElement?.tagName + ':' + (document.activeElement?.textContent ?? '').slice(0, 30));
  await show(page).catch(() => undefined); await page.waitForTimeout(400); if (await there()) { await page.goBack({ timeout: 4000 }).catch(e => { out.backErr = String(e).slice(0, 80); }); await page.waitForTimeout(500); out.browserBack = { url: page.url(), sheet: await there().catch(() => null) }; }
  say(out);
});
