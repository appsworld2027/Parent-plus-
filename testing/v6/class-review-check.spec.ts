// V6.6-CHG-36, V6-SHT-34 to 37: "Check your review" beside V6 (at the top, in the middle and at the end of the page), and what the coach does with the lines.
// Two things stand on both sides alike: V6's activities, skills and aim are fixed samples and the app shows those of the class's own lesson (V6-GAP-23), so the class has that lesson saved; the words service answers with V6's own example at V6's own seconds.
import { expect, test, type Browser, type Page } from '@playwright/test';
import { SAY, SUBJECTS, button, calls, openReview, prepareWords, sameSheet, sheet, v6Review } from './class-review.support';
import { reach } from './reach';
import type { Data, Subject } from './w6-support';

type Info = { outputPath: (n: string) => string };
/** V6's own activities (`AC`), skills (`chips`) and theme. */
const LESSON: Record<string, { title: string; stages: string[]; observe: string[] }> = {
  drawing: { title: 'Shapes to characters', stages: ['One circle, five creations', 'Shapes to characters', 'Draw your own character', 'Gallery walk'], observe: ['Colour mixing', 'Fine motor', 'Focus', 'Confidence', 'Following steps'] },
  gymnastics: { title: 'Balance and body control', stages: ['Joint circles and jog', 'Balance and body control', 'Beam walk', 'Stretch and reflect'], observe: ['Balance', 'Strength', 'Focus', 'Confidence', 'Safe landing'] },
};
const lesson = (id: string) => ({ id: 'p1', status: 'approved', version: 1, source_plan_id: null, plan: { pack: id, curriculumVersion: 1, templateId: 'own', objective: '', minutes: 60, materials: [], title: LESSON[id].title, observe: LESSON[id].observe, stages: LESSON[id].stages.map((title, i) => ({ kind: ['warmup', 'main', 'explore', 'close'][i], title, minutes: 15, steps: [] })) } });
/** The seconds V6 gives each sentence of a recording of 42. */
const heard = (text: string) => ({ text, parts: [...text.matchAll(/[^.]+\./g)].map(m => { const said = m[0].trim(), from = text.indexOf(said); return { at: Math.floor(from / text.length * 42), text: said }; }) });
const about = (who: Subject, over: Data = {}): Data => ({ ...over, tables: { session_plans: [lesson(who.id)], /* V6 marks the last child away */ attendance: [{ student_id: 'k5', status: 'absent' }], ...over.tables }, functions: { 'review-words': heard(SAY[who.id]), 'review-sort': { fail: 503 }, ...over.functions } });
async function talked(page: Page, who: Subject) { await openReview(page, who, about(who)); await button(page, 'Start recording').click(); await button(page, 'Stop and listen').click(); await button(page, 'Prepare my review').click(); await expect(sheet(page).getByText('Check your review', { exact: true })).toBeVisible(); }
const BODY = '[data-testid=v6-review-sheet] > div:last-child';
/** The part that scrolls, moved to `to` of its way: 0 top, 1 end. Gives how far it can go. */
const roll = (page: Page, root: string, to: number) => page.evaluate(([sel, n]) => { const e = [...document.querySelectorAll<HTMLElement>(`${sel}, ${sel} *`)].find(x => x.tagName !== 'TEXTAREA' && /auto|scroll/.test(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight + 20); if (!e) return 0; const way = e.scrollHeight - e.clientHeight; e.scrollTop = Math.round(way * Number(n)); return way; }, [root, to] as const);
async function beside(page: Page, browser: Browser, who: Subject, info: Info, name: string, script: string, edit?: () => void) {
  for (const [where, to] of [['top', 0], ['middle', 0.5], ['end', 1]] as const) {
    const v6 = await v6Review(browser, who, script, { edit }); await v6.evaluate(() => { document.querySelectorAll('#p1 .rvs.idea').forEach(e => { e.textContent = 'Idea'; }); }) /* only what the AI service gave is called AI (15039); these are the fixed rules */; const theirs = await roll(v6, '#p1 .hov .hsh', to);
    await expect.poll(async () => Math.abs(theirs - await roll(page, BODY, to)), { message: `the length of the page is V6's ${theirs}` }).toBeLessThanOrEqual(2); await sameSheet(page, v6, info, `${name}-${who.id}-${where}`);
  }
}
const LONG = 90_000; // three prototypes in each
const REVIEW = "act('rvdemo:review',1)", FIRST = "+S.rvd.items.find(i=>i.on).id,1)";
/** Master 4.3 point 3 (tick, change, move, remove, add): the app has "Move to", V6 does not draw it. V6 gets it in its own row as its own small button, so its look and the place of the other two are compared as well. */
const moveTo = () => { const done = document.querySelector('#p1 [data-a=rvdone]')!, b = document.createElement('button'); b.className = 'btn sm'; b.textContent = 'Move to'; done.before(b); };

for (const who of [SUBJECTS[0], SUBJECTS[2]]) test.describe(() => { test.describe.configure({ timeout: LONG });
  test(`V6-SHT-34, check the lines, ${who.id}`, async ({ page, browser }, info) => { await talked(page, who); await beside(page, browser, who, info, '34', REVIEW); });
  test(`V6-SHT-35, the exact words behind a line, ${who.id}`, async ({ page, browser }, info) => { await talked(page, who); await button(page, /^You said/).first().click(); await beside(page, browser, who, info, '35', `${REVIEW};act('rvsr:'${FIRST}`); });
  test(`V6-SHT-36, a line being changed, ${who.id}`, async ({ page, browser }, info) => { await talked(page, who); await button(page, /^Edit: /).first().click(); await page.getByLabel('Edit this line').blur() /* V6 marks a field in use with a ring around it, every field of the app with the colour of its border: compared at rest */; await beside(page, browser, who, info, '36', `${REVIEW};act('rved:'${FIRST}`, moveTo); });
  test(`V6-SHT-37, only taps, ${who.id}`, async ({ page, browser }, info) => { await openReview(page, who, about(who)); await button(page, 'Taps').click(); await beside(page, browser, who, info, '37', "act('rvdemo:start',1);act('rvtaps',1)"); });
});

/* ---------- what the coach does with the lines, with typed words ---------- */
const DRAW = SUBJECTS[0], line = (page: Page, text: string) => sheet(page).getByRole('checkbox', { name: `Keep: ${text}`, exact: true }), edits = (page: Page, text: string) => button(page, `Edit: ${text}`), field = (page: Page) => page.getByLabel('Edit this line');
/** `drawing` has Aarav, Mira S, Mira K, Kabir, Diya and Rohan; Rohan is marked away. */
async function wrote(page: Page, words: string, over: Data = {}) { await openReview(page, DRAW, about(DRAW, over)); await prepareWords(page, words); }
const saves = async (page: Page) => (await calls(page)).filter(c => c[0] === 'save_class_review').map(c => c[1]);
const save = async (page: Page, title: string) => { await button(page, title).click(); await expect(sheet(page).getByText('Saved', { exact: true })).toBeVisible(); return (await saves(page))[0]; };
/** The words of one part of the page, from its heading to the next. */
const part = (page: Page, from: string, to?: string) => sheet(page).evaluate((e, [a, b]) => { const all = (e as HTMLElement).innerText, at = all.indexOf(`\n${a}\n`), end = b ? all.indexOf(`\n${b}\n`, at + 1) : -1; return all.slice(at, end < 0 ? undefined : end); }, [from, to ?? '']);

test('two children of one name: "Which Mira?" is asked, Save waits and leads to the question, the answer settles it', async ({ page }) => {
  await wrote(page, 'Aarav was brave today. The gallery walk worked well. We had enough time for every step. I think I spent too much time explaining. Mira helped a friend finish.');
  const ask = page.getByTestId('v6-review-ask'); await expect(ask).toHaveCount(1); await expect(ask).toContainText('Which Mira?'); await expect(ask).toContainText('“Mira helped a friend finish.”'); expect(await ask.getByRole('button').allInnerTexts()).toEqual(['Mira S', 'Mira K', 'Leave it out']);
  await button(page, 'Answer 1 question to save').click(); await expect(ask).toBeInViewport(); expect(await saves(page)).toEqual([]); await expect(ask.getByRole('button', { name: 'Mira S' })).toBeFocused();
  await ask.getByRole('button', { name: 'Mira K' }).click(); await expect(ask).toHaveCount(0); await expect(line(page, 'Helped a friend finish')).toBeChecked(); expect(await part(page, 'Students', 'You')).toMatch(/Mira K\n+✓\nHelped a friend finish/);
  const sent = await save(page, 'Save 5 notes'); expect(sent.p_lines.filter((l: any) => l.student).map((l: any) => [l.student, l.body])).toEqual([['k0', 'Brave today'], ['k2', 'Helped a friend finish']]);
});
test('"Leave it out" takes the line away', async ({ page }) => { await wrote(page, 'Aarav was brave. Mira helped a friend finish.'); await page.getByTestId('v6-review-ask').getByRole('button', { name: 'Leave it out' }).click(); await expect(page.getByTestId('v6-review-ask')).toHaveCount(0); await expect(line(page, 'Helped a friend finish')).toHaveCount(0); await expect(button(page, 'Save 1 note')).toBeVisible(); });
test('a name that is not on the list is asked; "Not a child" makes it a line of the class', async ({ page }) => {
  await wrote(page, 'Zoya was shy. Zoya helped at the end.'); const ask = page.getByTestId('v6-review-ask'); await expect(ask.first()).toContainText('Zoya isn’t in this class. Who is it?'); await expect(ask).toHaveCount(2); await expect(button(page, 'Answer 2 questions to save')).toBeVisible(); expect(await ask.first().getByRole('button').allInnerTexts()).toEqual(['Aarav', 'Mira S', 'Mira K', 'Kabir', 'Diya', 'Rohan', 'Not a child']);
  // One answer settles every line with that name.
  await ask.first().getByRole('button', { name: 'Not a child' }).click(); await expect(ask).toHaveCount(0); expect(await part(page, 'The class', 'Students')).toMatch(/Zoya was shy[\s\S]*Zoya helped at the end/); await expect(button(page, 'Save 2 notes')).toBeVisible();
});
test('a name in another spelling is marked as a guess, with the words; one tap takes it off the child and asks', async ({ page }) => {
  await wrote(page, 'Arav was brave.'); const ask = page.getByTestId('v6-review-ask'); await expect(ask).toHaveCount(0); await expect(line(page, 'Brave')).toBeChecked(); await expect(sheet(page).getByText('You said “Arav”. We took it as Aarav.')).toBeVisible(); await expect(sheet(page).getByText('“Arav was brave.”')).toBeVisible(); await expect(button(page, 'Save 1 note')).toBeVisible();
  await button(page, 'Not Aarav').click(); await expect(ask).toContainText('You said Arav. Who is it?'); await expect(ask.getByRole('button').first()).toHaveText('Aarav'); await expect(line(page, 'Brave')).toHaveCount(0); await expect(button(page, 'Answer 1 question to save')).toBeVisible();
  await ask.getByRole('button', { name: 'Aarav' }).click(); expect((await save(page, 'Save 1 note')).p_lines).toEqual([expect.objectContaining({ student: 'k0', body: 'Brave', quote: 'Arav was brave.' })]);
});
test('Save goes first to a guess that is below the screen, then saves; one that was in sight is saved at once', async ({ page }) => {
  await wrote(page, `${['The room was loud', 'The mats were wet', 'We sang a song', 'The warm up was long', 'We used the big hall', 'The paint was dry', 'The game was quick', 'We cleaned the floor'].join('. ')}. Arav was brave.`); const mark = page.getByTestId('v6-guess'); await expect(mark).not.toBeInViewport(); const go = button(page, /^Save 9 notes$/); await go.dblclick();
  await expect(mark).toBeInViewport({ ratio: 1 }); expect(await saves(page)).toHaveLength(0); await page.waitForTimeout(800); await go.click(); await expect(sheet(page).getByText('Saved', { exact: true })).toBeVisible(); expect(await saves(page)).toHaveLength(1);
});
test('a line is ticked off, changed, moved, removed and added: only what is ticked is saved, as it stands', async ({ page }) => {
  await wrote(page, 'The room was loud. Aarav was brave. The gallery walk worked well. We ran out of paper.');
  await line(page, 'Gallery walk worked well').click(); await expect(line(page, 'Gallery walk worked well')).not.toBeChecked();
  await edits(page, 'Brave').click(); await expect(field(page)).toBeFocused(); await expect(field(page)).toHaveValue('Brave'); await expect(sheet(page).getByText('Tap Done to keep your change')).toBeVisible(); await expect(button(page, /^Save/)).toHaveCount(0); await field(page).fill('  Brave with   the scissors '); await button(page, 'Done').click(); await expect(edits(page, 'Brave with the scissors')).toBeFocused(); await expect(button(page, 'You wrote, then edited')).toHaveCount(1);
  await edits(page, 'The room was loud').click(); await button(page, 'Move to').click(); await sheet(page).getByRole('group', { name: 'Move to' }).getByRole('button', { name: 'You', exact: true }).click(); expect(await part(page, 'You', 'Next class')).toContain('The room was loud');
  await edits(page, 'We ran out of paper').click(); await button(page, 'Remove').click(); await expect(sheet(page).getByText('We ran out of paper', { exact: true })).toHaveCount(0);
  await button(page, '+ Add a line').last().click(); await field(page).fill('Bring the blue rope'); await button(page, 'Done').click(); expect(await part(page, 'Next class')).toMatch(/Bring the blue rope\n+You added/);
  const sent = await save(page, 'Save 3 notes'); expect(sent.p_lines.map((l: any) => [l.section, l.student, l.body, l.source, l.edited])).toEqual([['student', 'k0', 'Brave with the scissors', 'wrote', true], ['next', null, 'Bring the blue rope', 'added', false]]); expect(sent.p_reflections.map((l: any) => l.body)).toEqual(['The room was loud']);
});
test('a line moves to a child only by name, and changed back it is not "edited"', async ({ page }) => {
  await wrote(page, 'The room was loud.'); await edits(page, 'The room was loud').click(); await field(page).fill('Loud'); await field(page).fill('The room was loud'); await button(page, 'Done').click(); await expect(button(page, 'You wrote')).toHaveCount(1);
  await edits(page, 'The room was loud').click(); await button(page, 'Move to').click(); const to = sheet(page).getByRole('group', { name: 'Move to' }); expect(await to.getByRole('button').allInnerTexts()).toEqual(['You', 'Next class', 'Students']); await to.getByRole('button', { name: 'Students' }).click(); expect(await to.getByRole('button').allInnerTexts()).toEqual(['Aarav', 'Mira S', 'Mira K', 'Kabir', 'Diya', 'Rohan']); await to.getByRole('button', { name: 'Diya' }).click();
  expect((await save(page, 'Save 1 note')).p_lines).toEqual([expect.objectContaining({ section: 'student', student: 'k4', body: 'The room was loud', edited: false })]);
});
test('typing is never lost: the cross and "Keep reviewing", "Finish later" and back; a line left empty goes on Done', async ({ page }) => {
  await wrote(page, 'The room was loud. We painted.'); await edits(page, 'The room was loud').click(); await field(page).fill('The room was calm'); await button(page, 'Close').click(); await expect(sheet(page).getByText('Nothing is saved yet')).toBeVisible(); await button(page, 'Keep reviewing').click(); await expect(edits(page, 'The room was calm')).toBeVisible(); await expect(button(page, 'You wrote, then edited')).toHaveCount(1);
  await edits(page, 'We painted').click(); await field(page).fill('We painted leaves'); await button(page, 'Close').click(); await button(page, 'Finish later').click(); await expect(sheet(page)).toHaveCount(0); await button(page, 'Continue').click(); await expect(edits(page, 'We painted leaves')).toBeVisible();
  await edits(page, 'We painted leaves').click(); await field(page).fill(' '); await expect(button(page, 'Move to')).toHaveCount(0); await button(page, 'Close').click(); await button(page, 'Keep reviewing').click(); await expect(field(page)).toBeVisible(); await button(page, 'Done').click(); await expect(button(page, 'Save 1 note')).toBeVisible();
});
test('every line shows its source, and one tap opens its exact words', async ({ page }) => {
  await wrote(page, 'The room was loud. Aarav was brave. I think I rushed the end.'); await button(page, 'Kabir').click(); await button(page, 'Quiet today').click(); await button(page, '+ Add a line').first().click(); await field(page).fill('New brushes'); await button(page, 'Done').click();
  for (const [text, source, words] of [['The room was loud', 'You wrote', '“The room was loud.”'], ['Brave', 'You wrote', '“Aarav was brave.”'], ['I rushed the end', 'You wrote', '“I think I rushed the end.”'], ['Quiet today', 'You tapped', 'One tap from you. Nothing was added.'], ['New brushes', 'You added', 'Written by you on this screen.']]) {
    const box = line(page, text).locator('xpath=..'), from = box.getByRole('button', { name: source, exact: true }); await expect(from).toHaveAttribute('aria-expanded', 'false'); await from.click(); await expect(from).toHaveAttribute('aria-expanded', 'true'); await expect(box.getByText(words, { exact: true })).toBeVisible(); await from.click(); await expect(box.getByText(words, { exact: true })).toHaveCount(0);
  }
});
test('ideas: at most four, never on in advance, saved only when added, gone with their line', async ({ page }) => {
  await wrote(page, 'Aarav needs practice with colour mixing. Kabir needs practice with focus. Diya needs practice with following steps. I spent too much time explaining. The gallery walk worked well.'); const adds = button(page, /^Add: /); await expect(adds).toHaveCount(4); await expect(button(page, '✓ Added')).toHaveCount(0); await expect(button(page, 'Save 5 notes')).toBeVisible();
  await button(page, 'Add: Give Aarav more time on colour mixing').click(); await expect(button(page, 'Save 6 notes')).toBeVisible(); await line(page, 'Needs practice with colour mixing').click(); await expect(sheet(page).getByText('Give Aarav more time on colour mixing')).toHaveCount(0); await expect(button(page, 'Save 4 notes')).toBeVisible(); await expect(button(page, 'Add: Bring in the gallery walk earlier')).toBeVisible();
  await button(page, 'Idea').first().click(); await expect(sheet(page).getByText('Because you said “Kabir needs practice with focus.”')).toBeVisible(); await button(page, 'No thanks: Start with a shorter explanation').click(); await expect(sheet(page).getByText('Start with a shorter explanation')).toHaveCount(0); await button(page, 'Add: Give Kabir more time on focus').click();
  expect((await save(page, 'Save 5 notes')).p_lines.filter((l: any) => l.section === 'next')).toEqual([expect.objectContaining({ source: 'added', body: 'Give Kabir more time on focus' })]);
});
test('a sentence with a safety word is marked and makes no idea', async ({ page }) => {
  await wrote(page, 'Aarav needs practice with focus and hurt his knee. Diya was brave.'); await expect(sheet(page).getByText('This line stays with you. It is never offered for a parent.')).toHaveCount(1); await expect(button(page, 'AI idea')).toHaveCount(0);
  await page.getByTestId('v6-review-ask').getByRole('button', { name: 'Aarav', exact: true }).click(); await expect(sheet(page).getByText('This line stays with you. It is never offered for a parent.')).toHaveCount(1); // a safety line is always asked
  await edits(page, 'Brave').click(); await field(page).fill('Diya was crying'); await button(page, 'Done').click(); await expect(sheet(page).getByText('This line stays with you. It is never offered for a parent.')).toHaveCount(2); expect((await save(page, 'Save 2 notes')).p_lines.map((l: any) => !!l.safety)).toEqual([true, true]);
});
test('taps: the aim, activities, the length and a child nobody mentioned; the same tap again takes it back', async ({ page }) => {
  await openReview(page, DRAW, about(DRAW)); await button(page, 'Taps').click(); await expect(button(page, 'Nothing to save yet')).toBeDisabled(); const group = (name: string) => sheet(page).getByRole('group', { name, exact: true });
  const aim = group('Aim: Shapes to characters. Reached?'); await aim.getByRole('button', { name: 'Partly' }).click(); await expect(aim.getByRole('button', { name: 'Partly' })).toHaveAttribute('aria-pressed', 'true'); await aim.getByRole('button', { name: 'Yes' }).click(); await aim.getByRole('button', { name: 'Yes' }).click(); await expect(button(page, 'Nothing to save yet')).toBeVisible(); await aim.getByRole('button', { name: 'Yes' }).click();
  await group('Gallery walk').getByRole('button', { name: 'Worked' }).click(); await group('Draw your own character').getByRole('button', { name: 'Didn’t' }).click(); await group('Shapes to characters').getByRole('button', { name: 'Worked' }).click(); await group('Shapes to characters').getByRole('button', { name: 'Worked' }).click(); await group('Class length').getByRole('button', { name: 'About right' }).click();
  await button(page, 'Mira S').click(); await expect(sheet(page).getByText('Mira S today')).toBeVisible(); await button(page, 'Joined in well').click(); await expect(line(page, 'Joined in well')).toBeChecked(); await expect(button(page, 'Mira S')).toHaveCount(0);
  await button(page, 'Kabir').click(); await button(page, 'Write').click(); await expect(field(page)).toBeFocused(); await page.keyboard.type('Drew a tall house'); await button(page, 'Done').click();
  const sent = await save(page, 'Save 6 notes'); expect(sent.p_review).toMatchObject({ mode: 'taps', aim: 'yes', pace: 'right' }); expect(sent.p_lines.map((l: any) => [l.section, l.student, l.activity_name, l.worked, l.source])).toEqual([['class', null, 'Gallery walk', true, 'tapped'], ['class', null, 'Draw your own character', false, 'tapped'], ['student', 'k1', null, null, 'tapped'], ['student', 'k3', null, null, 'added']]); expect(sent.p_skills).toEqual([expect.objectContaining({ skill: 'Engagement', value: 'up' })]);
});
test('a child marked away: not offered, and said where the words name them', async ({ page }) => {
  await wrote(page, 'We painted.'); await expect(sheet(page).getByText('Away: Rohan', { exact: true })).toBeVisible(); await expect(button(page, 'Rohan')).toHaveCount(0); await button(page, 'See or edit').click(); await page.getByLabel('Your words').fill('We painted. Rohan was brave.'); await button(page, 'Sort my words again').click(); await expect(line(page, 'Brave')).toBeChecked(); await expect(sheet(page).getByText('Rohan is marked away in the register.')).toBeVisible(); await expect(sheet(page).getByText('Away: Rohan', { exact: true })).toHaveCount(0);
});

/** 200 percent text, as testing/v6/record-bar.spec.ts does it, the fields too. */
const twice = (page: Page) => page.evaluate(() => { const all = [...document.querySelectorAll<HTMLElement>('body *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim()) || /INPUT|TEXTAREA/.test(e.tagName)).map(e => { const s = getComputedStyle(e); return [e, parseFloat(s.fontSize), parseFloat(s.lineHeight)] as const; });
  for (const [e, f, l] of all) { e.style.setProperty('font-size', `${f * 2}px`, 'important'); if (l) e.style.setProperty('line-height', `${l * 2}px`, 'important'); } });
/** Words of the sheet that leave the phone, are cut, or lie over each other; and buttons over each other. */
const faults = (page: Page) => sheet(page).evaluate(root => {
  const out: string[] = [], words: { t: string; host: Element | null; r: DOMRect[] }[] = [], walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), hostOf = (e: Element | null) => { while (e && !/auto|scroll/.test(getComputedStyle(e).overflowY)) e = e.parentElement; return e; };
  for (let n = walk.nextNode(); n; n = walk.nextNode()) { const e = n.parentElement!, t = n.textContent!.trim(); if (!t || e.tagName === 'TEXTAREA') continue; const range = document.createRange(); range.selectNodeContents(n); const r = [...range.getClientRects()].filter(q => q.width > 1 && q.top < e.getBoundingClientRect().bottom - 2 /* past the two lines of the coach's words */); const host = hostOf(e);
    if (r.some(q => q.left < -1 || q.right > innerWidth + 1)) out.push(`outside: ${t}`); if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow === 'hidden' && !getComputedStyle(e).webkitLineClamp) out.push(`cut: ${t}`); words.push({ t, host, r }); }
  const over = (a: DOMRect, b: DOMRect, y: number) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > y;
  words.forEach((a, i) => words.slice(i + 1).forEach(b => { if (a.host === b.host && a.r.some(p => b.r.some(q => over(p, q, Math.min(p.height, q.height) / 2)))) out.push(`over: ${a.t} / ${b.t}`); }));
  const taps = [...root.querySelectorAll<HTMLElement>('[role=button],button,[role=checkbox],textarea')]; taps.forEach((a, i) => taps.slice(i + 1).forEach(b => { if (!a.contains(b) && !b.contains(a) && hostOf(a) === hostOf(b) && over(a.getBoundingClientRect(), b.getBoundingClientRect(), 1)) out.push(`buttons over: ${a.getAttribute('aria-label') ?? a.innerText} / ${b.getAttribute('aria-label') ?? b.innerText}`); }));
  return out;
});
for (const width of [320, 430]) for (const large of [false, true]) test(`${width} wide${large ? ', 200 percent text' : ''}: nothing covered, cut or out of reach`, async ({ page }, info) => {
  test.setTimeout(90_000); await page.setViewportSize({ width, height: 812 }); await page.emulateMedia({ reducedMotion: 'reduce' }); await openReview(page, DRAW, about(DRAW)); await button(page, 'Start recording').click(); await button(page, 'Stop and listen').click(); await button(page, 'Prepare my review').click(); await expect(page.getByTestId('v6-review-ask')).toBeVisible(); await button(page, 'Kabir').click();
  const look = async (name: string) => { if (large) await twice(page); await page.waitForTimeout(300); await page.screenshot({ path: info.outputPath(`${name}.png`) }); expect(await faults(page), name).toEqual([]); };
  await look('lines');
  // Everything scrolls clear of the foot, which stays on the phone.
  for (const b of await sheet(page).locator('[role=button],[role=checkbox]').all()) { await b.scrollIntoViewIfNeeded(); expect(await b.evaluate(e => { const r = e.getBoundingClientRect(), at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1 && (e.contains(at) || !!at?.contains(e)); }), await b.getAttribute('aria-label') ?? await b.innerText()).toBe(true); }
});
for (const width of [320, 430]) test(`${width} wide, 200 percent text: a line being changed, with the places it can move to`, async ({ page }, info) => {
  test.setTimeout(60_000); await page.setViewportSize({ width, height: 812 }); await page.emulateMedia({ reducedMotion: 'reduce' }); await wrote(page, SAY.drawing); await edits(page, 'Gallery walk worked really well').click(); await button(page, 'Move to').click(); await twice(page); await page.waitForTimeout(300); await page.screenshot({ path: info.outputPath('edit.png') }); expect(await faults(page)).toEqual([]);
});
// V6 draws the words of a line and its source 4 apart, about 72 points for both, and the rows of activities 41.5 apart: a source, a skill and an activity answer in 41. The words of a line answer in 44 points and more, because the free room beside its source and skills is theirs.
test('every button of the page answers in 44 points, or in all the room V6 gives it', async ({ page }) => {
  test.setTimeout(60_000); await talked(page, DRAW); await button(page, 'Kabir').click(); const small: string[] = [];
  for (const b of await sheet(page).locator('[role=button],[role=checkbox]').all()) { const r = await reach(b); const name = (await b.getAttribute('aria-label') ?? await b.innerText()).trim(), high = /^(Worked|Didn’t|(AI i|I)dea)$|^You said|Tap to change$/.test(name) ? 41 : 43 /* measured in half points */; if (r.w < 43 || r.h < high) small.push(`${name} ${r.w}x${r.h}`); } expect(small).toEqual([]);
});
test('keyboard only: a line is ticked off, another changed, and the review saved', async ({ page }) => {
  await wrote(page, 'The room was loud. Aarav was brave.'); const to = async (name: string | RegExp) => { for (let i = 0; i < 60; i++) { await page.keyboard.press('Tab'); if (await page.evaluate(n => { const e = document.activeElement as HTMLElement, own = e.getAttribute('aria-label') ?? e.innerText; return own === n; }, String(name))) return; } throw new Error(`Tab does not reach ${name}`); };
  await to('Keep: The room was loud'); await page.keyboard.press('Space'); await expect(line(page, 'The room was loud')).not.toBeChecked(); await expect(line(page, 'The room was loud')).toBeFocused();
  await to('Edit: Brave'); await page.keyboard.press('Enter'); await expect(field(page)).toBeFocused(); await page.keyboard.press('End'); await page.keyboard.type(' with paint'); await to('Done'); await page.keyboard.press('Enter'); await expect(edits(page, 'Brave with paint')).toBeFocused();
  await to('Save 1 note'); await page.keyboard.press('Enter'); await expect(sheet(page).getByText('Saved', { exact: true })).toBeVisible(); expect((await saves(page))[0].p_lines.map((l: any) => l.body)).toEqual(['Brave with paint']);
});
