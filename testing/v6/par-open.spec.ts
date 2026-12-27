// V6-SCR-52, route `par_open`: the coach page a parent opens from a link (V6-R-32), and the coach's own preview of it. V6-FIX-07, V6-R-44, V6-R-46.
import { expect, test, type Page } from '@playwright/test';
import { SLUG, TOKEN, guestAnswers, guestCalls, nothingCut, openGuest, publicFor, setAnswer } from './parent-support';
import { reach } from './reach';
import { SUBJECTS, button } from './w6-support';
import { test as published } from './productionSite'; // where a course or its words are a file of their own

// V6.5 draws the coach's preview of this page (page.spec.ts compares the same component with it); a visitor's own view has no bar, menu or frame around it, so it is asked for what it must have.
for (const who of SUBJECTS) for (const width of [320, 390]) test(`a guest reads the page, ${who.id}, ${width}: four tabs, and both ways to reach the coach always in sight (CHG-21, V6-R-70, 73)`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 640 }); await openGuest(page, guestAnswers(who)); const body = page.getByTestId('v6-par_open'); await expect(body).toContainText('About the programme');
  for (const tab of ['Programme', 'Batches', 'FAQ', 'About']) { await button(page, tab).click(); for (const name of ['Enquire now', 'Ask a question']) await expect(button(page, name)).toBeInViewport({ ratio: 1 }); await nothingCut(page, 'par_open'); }
  for (const word of ['Parent view', 'Parents don’t see this bar', 'Publish', SLUG]) await expect(body).not.toContainText(word); await expect(page.getByTestId('v6-bottombar')).toHaveCount(0); await page.screenshot({ path: info.outputPath('guest.png') });
});
test('the tabs do not turn here, so no line runs under the chosen one: it is simply whole (V6.5)', async ({ page }) => {
  await openGuest(page, guestAnswers(SUBJECTS[0])); for (const tab of ['About', 'FAQ']) { await button(page, tab).click(); expect(await page.getByTestId('v6-tab-line').evaluate(e => [e.getAnimations().length, Math.round(e.getBoundingClientRect().width) === Math.round(e.parentElement!.clientWidth - 36)])).toEqual([0, true]); }
});
test('a guest with very large text on a low phone: the page keeps its room, and the two ways to the coach stand at its end', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 420 }); await openGuest(page, guestAnswers(SUBJECTS[0])); await expect(page.getByTestId('v6-par_open')).toContainText('About the programme');
  await button(page, 'Enquire now').focus(); await page.evaluate(() => { (window as any).__held = document.activeElement; });
  await page.getByTestId('v6-enquire-card').evaluate(e => { for (const x of e.querySelectorAll<HTMLElement>('*')) if (!x.children.length && x.textContent) { x.style.setProperty('font-size', '30px', 'important'); x.style.setProperty('line-height', '40px', 'important'); } });
  await expect.poll(() => page.getByTestId('v6-page-panel').evaluate(e => { let h: Element | null = e; while (h && !(/auto|scroll/.test(getComputedStyle(h).overflowY) && h.scrollHeight > h.clientHeight + 1)) h = h.parentElement; return h?.clientHeight ?? 0; })).toBeGreaterThan(250); expect(await page.evaluate(() => { const held = (window as any).__held as HTMLElement; return [held.getAttribute('aria-label') ?? held.textContent, held.isConnected, document.activeElement === held]; }), 'the button is moved, never drawn anew: a finger or a screen reader on it keeps it').toEqual(['Enquire now', true, true]);
  await button(page, 'Enquire now').scrollIntoViewIfNeeded(); await expect(button(page, 'Enquire now')).toBeInViewport({ ratio: 0.9 });
});
// The coach's own preview is reached from Your coaching page (lane identity, not in this branch): tests/component/V6ParentPreview covers it; its look is NOT RUN (TRACE V6-SCR-52).
test('facts that are not known are left out, and the coach’s typed words are not shown (V6-R-44)', async ({ page }) => {
  await openGuest(page, { ...guestAnswers(SUBJECTS[0]), v6_page_extra: { fail: 404 }, public_coach_page_v2: { ...publicFor(SUBJECTS[0]), age_group: '', area: '', timings: [] } });
  const body = page.getByTestId('v6-par_open'); await expect(body).toContainText('About the programme');
  for (const word of ['Age group', 'Studio', 'batches', 'typed in the earlier editor', 'Indiranagar', '12 years']) await expect(body).not.toContainText(word);
});
// The server never gives a visitor the coach's full name (coach_name is empty), as P303 found on real services.
for (const [name, called, headline, agree] of [['Rohan Sir', true, 'with Rohan Sir.', 'Rohan Sir'], ['Rohan Sir', undefined, 'with Rohan Sir.', 'Rohan Sir'], ['Coach Raj', true, 'with Coach Raj.', 'Coach Raj'], ['Rohan', false, 'with Coach Rohan.', 'Coach Rohan']] as const)
  test(`a visitor reads one name for the coach: ${name}, ${called === undefined ? 'older server' : called ? 'their own answer' : 'box left empty'} (QA-DEF-14401)`, async ({ page }) => {
    const all = guestAnswers(SUBJECTS[3]); await openGuest(page, { ...all, public_coach_page_v2: { ...publicFor(SUBJECTS[3]), coach_name: '' }, v6_page_extra: { ...all.v6_page_extra, name, ...(called !== undefined && { called }) } });
    await expect(page.getByTestId('v6-par_open')).toContainText(`Football coaching ${headline}`); await expect(page.getByTestId('v6-par_open')).not.toContainText('Coach Coach'); if (name !== 'Rohan') await expect(page.getByTestId('v6-par_open')).not.toContainText(`Coach ${name}`);
    await button(page, 'Enquire now').click(); await expect(page.getByText(`I agree to share these details with ${agree} only.`, { exact: true })).toBeVisible();
  });
test('unknown, switched off and never published say the same', async ({ page }) => {
  await openGuest(page, { ...guestAnswers(SUBJECTS[0]), public_coach_page_v2: null }); await expect(page.getByTestId('public-unavailable')).toContainText('This page is closed at the moment'); await expect(page.getByTestId('public-unavailable')).toContainText('Ask the coach when it opens again.'); await expect(page).toHaveTitle('Coach page');
  expect((await guestCalls(page)).filter(c => /event/.test(c[0]))).toEqual([]);
});
test('no connection: says so, and Try again opens the page; one view is counted', async ({ page }) => {
  await openGuest(page, { ...guestAnswers(SUBJECTS[0]), public_coach_page_v2: 'offline' }, SLUG); await expect(page.getByTestId('v6-error')).toBeVisible();
  await setAnswer(page, 'public_coach_page_v2', publicFor(SUBJECTS[0])); await button(page, 'Try again').click(); await expect(page.getByTestId('v6-par_open')).toContainText('About the programme');
  const sent = await guestCalls(page); expect(sent.filter(c => c[0] === 'record_page_event_by_ref')).toHaveLength(1); expect(sent.every(c => !('p_ref' in c[1]) || c[1].p_ref === SLUG)).toBe(true); expect(TOKEN).toHaveLength(64);
});
test('no account, and the browser’s own Back works between the screens', async ({ page }) => {
  await openGuest(page, guestAnswers(SUBJECTS[0]));
  await button(page, 'Ask a question').click(); await expect(page.getByTestId('v6-par_faq')).toBeVisible(); await page.goBack(); await expect(page.getByTestId('v6-par_open')).toBeVisible();
  await button(page, 'Enquire now').click(); await expect(page.getByTestId('v6-par_enq')).toBeVisible(); await button(page, 'Back').click(); await expect(page.getByTestId('v6-par_open')).toBeVisible();
});
for (const [size, width] of [['S', 390], ['L', 320], ['L', 430]] as const) test(`${size} text, ${width} wide: nothing is cut`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await openGuest(page, guestAnswers(SUBJECTS[2], size)); await expect(page.getByTestId('v6-par_open')).toContainText('About the programme'); await nothingCut(page, 'par_open');
});
test('Ask a question and Enquire now answer in 44 by 44 (P284)', async ({ page }) => { await openGuest(page, guestAnswers(SUBJECTS[0])); for (const name of ['Ask a question', 'Enquire now']) { const r = await reach(button(page, name)); expect(r.h, name).toBeGreaterThanOrEqual(44); expect(r.w, name).toBeGreaterThanOrEqual(44); } });
for (const size of ['M', 'L'] as const) for (const who of SUBJECTS) test(`at 320 the headline stands beside the character, ${who.id}, ${size} (P284)`, async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 812 }); await page.emulateMedia({ reducedMotion: 'reduce' }); await openGuest(page, guestAnswers(who, size)); const top = page.getByTestId('v6-page-top'), picture = (await top.locator('img').boundingBox())!; await page.screenshot({ path: info.outputPath('page.png') });
  expect(await top.getByRole('heading').evaluate(e => { const r = document.createRange(); r.selectNodeContents(e); return Math.max(...[...r.getClientRects()].map(b => b.right)); })).toBeLessThanOrEqual(picture.x + picture.width * 0.2);
});
test('a coach who never said where they teach is not called a studio; one who teaches at families’ homes or online is called that (QA-DEF-13441)', async ({ page }) => {
  for (const [modes, word] of [[[], null], [['home'], 'Home'], [['online'], 'Online']] as const) {
    await openGuest(page, { ...guestAnswers(SUBJECTS[0]), public_coach_page_v2: { ...publicFor(SUBJECTS[0]), teaching_modes: modes } }); const body = page.getByTestId('v6-par_open'); await expect(body.getByText('Indiranagar', { exact: true })).toBeVisible();
    await expect(body).not.toContainText('Studio'); if (word) await expect(body.getByText(new RegExp(`^${word}`)).first()).toBeVisible();
  }
});
test('without a connection the line on the light page can be read: 4.5 to 1 at least (QA-DEF-13565)', async ({ page, context }) => {
  await openGuest(page, guestAnswers(SUBJECTS[0])); await expect(page.getByTestId('v6-par_open')).toContainText('About the programme'); await context.setOffline(true); const line = page.getByTestId('v6-offline'); await expect(line).toBeVisible();
  const ratio = await line.evaluate(box => {
    const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number), solid = (e: HTMLElement | null): number[] => { if (!e) return [255, 255, 255]; const [r, g, b, a = 1] = rgb(getComputedStyle(e).backgroundColor); if (a === 1 && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)') return [r, g, b]; const under = solid(e.parentElement); return [r, g, b].map((x, i) => x * a + under[i] * (1 - a)); };
    const words = [...box.querySelectorAll<HTMLElement>('*')].find(e => e.childNodes.length && [...e.childNodes].every(n => n.nodeType === 3))!, light = (c: number[]) => { const [r, g, b] = c.map(x => { const v = x / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const [a, b] = [light(rgb(getComputedStyle(words).color)), light(solid(words))].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05);
  });
  expect(ratio).toBeGreaterThanOrEqual(4.5); const at = (await line.boundingBox())!; expect(at.x).toBeGreaterThanOrEqual(10); await page.screenshot({ path: test.info().outputPath('offline.png') });
});
/** Every headline this page has drawn, also one that stood for a single frame. */
const keepHeadlines = (page: Page) => page.addInitScript(() => {
  const seen: string[] = ((window as any).__headlines = []), look = () => { const h = document.querySelector('[data-testid=v6-par_open] h1')?.textContent; if (h && seen.at(-1) !== h) seen.push(h); };
  new MutationObserver(look).observe(document, { subtree: true, childList: true, characterData: true });
});
const headlines = (page: Page): Promise<string[]> => page.evaluate(() => (window as any).__headlines);
/** The file with drawing's words: built for the web, or as the development server names it. */
const WORDS = /\/drawing(-[0-9a-f]{32}\.js|\.en\.bundle)/;
const NEUTRAL = 'Little steps, big smiles.', OWN: Record<string, string> = { drawing: 'Little strokes, big imagination.' };
for (const who of SUBJECTS) test(`a parent sees one headline, the subject's own, from the first frame on, ${who.id}`, async ({ page }) => {
  await keepHeadlines(page); await openGuest(page, guestAnswers(who)); await expect(page.getByTestId('v6-par_open')).toContainText('About the programme'); await page.waitForTimeout(500);
  const seen = await headlines(page); expect(seen).toHaveLength(1); expect(seen[0]).not.toBe(NEUTRAL); if (OWN[who.id]) expect(seen[0]).toBe(OWN[who.id]);
});
published('while the subject’s words are on their way the page is still loading; without them it opens with the neutral ones', async ({ page }) => {
  let bring = () => undefined as void; const waits = new Promise<void>(r => { bring = r; }); let asked = 0;
  await page.route(WORDS, async r => { asked++; await waits; await r.continue(); });
  await keepHeadlines(page); await openGuest(page, guestAnswers(SUBJECTS[0])); await expect.poll(() => asked).toBeGreaterThan(0); await page.waitForTimeout(500);
  await expect(page.getByTestId('v6-loading')).toBeVisible(); expect(await headlines(page)).toEqual([]);
  bring(); await expect(page.getByRole('heading', { level: 1 })).toHaveText(OWN.drawing); expect(await headlines(page)).toEqual([OWN.drawing]);
  await page.unroute(WORDS); await page.route(WORDS, r => r.abort()); await page.reload(); await expect(page.getByRole('heading', { level: 1 })).toHaveText(NEUTRAL);
});
published('words that never arrive do not keep a parent waiting for ever', async ({ page }) => {
  await page.route(WORDS, () => undefined); await openGuest(page, guestAnswers(SUBJECTS[0])); await expect(page.getByRole('heading', { level: 1 })).toHaveText(NEUTRAL, { timeout: 9000 });
});
for (const [id, headline, words, own] of [['chess', 'Think first. Then move.', 'every chess class', true], ['yoga', 'Slow breath. Calm mind.', 'every yoga class', false], ['spoken_english', 'Say hello. Say it your way.', 'every spoken English class', false]] as const) for (const width of [320, 390]) test(`${id} at ${width}: its course's headline, and a picture at the top that no word touches (QA-DEF-14220, 14222)`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 812 }); const like = guestAnswers(SUBJECTS[0]), who = { ...like, public_coach_page_v2: { ...like.public_coach_page_v2, activity: 'As typed', pack: id }, v6_page_extra: { ...like.v6_page_extra, subject: id, ...(own && { gender: null }) /* no gender chosen: the neutral avatar; since 27 Dec 2026 every subject has its characters */ } };
  await keepHeadlines(page); await openGuest(page, who); await expect(page.getByRole('heading', { level: 1 })).toHaveText(headline); await expect(page.getByTestId('v6-par_open')).toContainText(words); expect(await headlines(page)).toEqual([headline]); await page.screenshot({ path: info.outputPath('top.png') });
  const top = await page.evaluate(() => { const box = (e: Element) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }, h = document.querySelector('[data-testid=v6-par_open] h1')!, panel = h.parentElement!.parentElement!, round = panel.querySelector(':scope > [aria-hidden=true] svg')?.closest('[aria-hidden=true]')?.getBoundingClientRect(), all = panel.getBoundingClientRect();
    const hit = round && [...h.parentElement!.children].filter(e => { const r = box(e); return r.right > round.left && r.left < round.right && r.bottom > round.top && r.top < round.bottom; }).map(e => e.textContent);
    return { round: round ? Math.round(round.width) : 0, inside: !!round && round.right <= all.right && round.bottom <= all.bottom, hit: hit ?? null, drawn: panel.querySelectorAll('img').length }; });
  if (own) expect(top).toMatchObject({ round: 72, inside: true, hit: [] }); else expect(top.round > 0 || top.drawn > 0).toBe(true);
});
