// Tab e, AI feedback (VL-E, VL-H-11, VL-I-05): run several providers on the transcript in use, read the results, and see exactly what was sent.
// Where it matters what left, the stand-in runs our own server code (runFeedback behind counted.ts) and catches the call at the far end. No service is asked.
import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';
import type { Env } from '../../supabase/functions/_shared/review/services.ts';
import type { FeedbackRequest, Result, Feedback, Sent } from '../../supabase/functions/_shared/voice-lab/contract.ts';
import { counted } from '../../supabase/functions/voice-lab/counted.ts';
import { runFeedback } from '../../supabase/functions/voice-lab/feedback/run.ts';
import { expect, test, type LabTest } from './support/lab.ts';
import { feedback, INPUTS, keptFeedback, keptTranscript, sent, transcript } from './support/samples.ts';
import { after } from './support/server.ts';
import { misfits } from './support/words.ts';

const ENV: Env = { CLOUDFLARE_ACCOUNT_ID: 'acc0000000000000000000000000000f', CLOUDFLARE_API_TOKEN: 'cf-token', CLOUDFLARE_ZDR_CONFIRMED: 'yes', GROQ_API_KEY: 'groq-key', GROQ_ZDR_CONFIRMED: 'yes' };
const SAID = 'Mira was brave on the beam. The warm up was too long. The children enjoyed the forward roll. Next time we will do cartwheels. Kabir hit Zoya on the head.';
const ANSWER = { coach: [{ text: 'The warm up was too long.', quote: 'The warm up was too long' }], parent: [{ text: 'The children enjoyed the forward roll.', quote: 'The children enjoyed the forward roll' }], children: [{ child: 'Child A', text: 'Child A was brave on the beam.', quote: 'Child A was brave on the beam' }, { child: 'Child A', text: 'Child A sang a song.', quote: 'sang a song' }], next: [{ text: 'You will do cartwheels.', quote: 'Next time we will do cartwheels' }], unsure: [{ text: 'It is not clear how long the warm up was.', quote: 'The warm up was too long' }] };
type Caught = { method: string; url: string; body: string };
/** Our own server code behind the door `feedback`; `far` is the service. Gives every call that left. */
function realServer(lab: LabTest, far: () => Response = () => new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(ANSWER) } }] }))): Caught[] {
  const caught: Caught[] = [];
  lab.server.doors.feedback = async c => {
    const request = c.json as FeedbackRequest, list: Sent[] = [], way = counted({ env: ENV, service: request.engine.startsWith('cloudflare') ? 'cloudflare' : 'groq', sent: list, use: async () => lab.server.left, send: (async (url: string, init: RequestInit) => { caught.push({ method: init.method!, url, body: String(init.body) }); return far(); }) as typeof fetch });
    return await runFeedback(request, { env: ENV, ask: way.ask, sent: list, signal: new AbortController().signal, code: way.code }) as Result<Feedback>;
  };
  return caught;
}
const said = (words = SAID, over = {}) => keptTranscript({ result: { ok: true, ...transcript(words) }, ...over });
const tick = (page: Page, name: string) => page.getByRole('checkbox', { name: `Use ${name}` });
const run = (page: Page) => page.getByRole('button', { name: 'Run', exact: true });
const result = (page: Page, name: string): Locator => page.getByRole('article', { name: `Result of ${name}` });
const part = (card: Locator, name: string) => card.getByRole('region', { name, exact: true });
const open = (card: Locator) => card.getByText('See what was sent').click();

test('VL-E-17 no transcript yet: what to do first', async ({ lab, page }) => {
  await lab.open('feedback'); await expect(page.getByText(/No transcript yet/)).toBeVisible(); await expect(page.getByText(/Live transcript/).last()).toBeVisible(); await expect(run(page)).toBeHidden();
});
test('VL-E-01 two services and the rules side by side, on the same words', async ({ lab, page }) => {
  await lab.give({ transcript: said() }); await lab.open('feedback'); await expect(page.getByText(/written by Whisper on Groq/)).toBeVisible();
  const cloud = page.locator('[data-option="groq-feedback"]'); await expect(cloud).toContainText('✓ Ready'); await expect(cloud).toContainText('Your words and your inputs go to our server. It hides the names before an AI is asked, and keeps nothing. The sound stays.'); await expect(cloud).toContainText('Free · 20 requests a day in this lab');
  await expect(page.locator('[data-option="fixed-rules"]')).toContainText('Nothing leaves this phone.');
  await tick(page, 'Fixed rules').check(); await tick(page, 'Text model on Cloudflare').check(); await tick(page, 'Text model on Groq').check(); await run(page).click();
  for (const name of ['Fixed rules', 'Text model on Cloudflare', 'Text model on Groq']) await expect(part(result(page, name), 'For the coach')).toBeVisible();
  const calls = lab.server.calls.filter(c => c.door === 'feedback'); expect(calls.map(c => c.json.engine).sort()).toEqual(['cloudflare-feedback', 'groq-feedback']); for (const c of calls) { expect(c.json.words).toBe(SAID); expect(c.json.instruction).toBeNull(); expect(c.json.inputs).toEqual(INPUTS); }
  const rows = (await lab.stored()).feedback; expect(rows).toHaveLength(3); expect(rows.every(r => r.transcript === 'tr-1' && r.input.words === SAID && r.is === null)).toBe(true);
  await page.reload(); await expect(page.getByRole('article', { name: /^Result of/ })).toHaveCount(3);
  await page.setViewportSize({ width: 1280, height: 900 }); const tops = await Promise.all(['Fixed rules', 'Text model on Groq'].map(async n => (await result(page, n).boundingBox())!.y)); expect(Math.abs(tops[0] - tops[1])).toBeLessThan(2);
});
test('VL-E-01 offline the rules still work, a service cannot be chosen and says why', async ({ lab, page, context }) => {
  await lab.give({ transcript: said() }); await lab.open('feedback'); await expect(tick(page, 'Text model on Groq')).toBeEnabled(); await context.setOffline(true);
  await expect(tick(page, 'Text model on Groq')).toBeDisabled(); await expect(page.locator('[data-option="groq-feedback"]')).toContainText('No connection'); await tick(page, 'Fixed rules').check(); await run(page).click();
  await expect(part(result(page, 'Fixed rules'), 'Each child')).toContainText('Mira'); await open(result(page, 'Fixed rules')); await expect(result(page, 'Fixed rules')).toContainText('Nothing was sent. The rules work on this phone.'); await context.setOffline(false); await expect(tick(page, 'Text model on Groq')).toBeEnabled();
});
test('VL-E-01 no key, none left and too many words: cannot be chosen, with the reason', async ({ lab, page }) => {
  const options = lab.server.doors.options; lab.server.left = { ...lab.server.left, groq: 0 };
  lab.server.doors.options = async c => { const a = await options(c) as any; return { ...a, options: a.options.map((o: any) => (o.option.id === 'cloudflare-feedback' ? { ...o, status: { state: 'needs-key', why: 'There is no key for this service on the server.' } } : o)) }; };
  await lab.give({ transcript: said() }); await lab.open('feedback'); await expect(tick(page, 'Text model on Cloudflare')).toBeDisabled(); await expect(page.locator('[data-option="cloudflare-feedback"]')).toContainText('There is no key for this service on the server.');
  await expect(tick(page, 'Text model on Groq')).toBeDisabled(); await expect(page.locator('[data-option="groq-feedback"]')).toContainText('used up for this service');
});
test('VL-E-01 more words than may be sent', async ({ lab, page }) => { await lab.give({ transcript: said('word '.repeat(1300)) }); await lab.open('feedback'); await expect(tick(page, 'Text model on Groq')).toBeDisabled(); await expect(page.locator('[data-option="groq-feedback"]')).toContainText('at most 6000 letters'); await expect(tick(page, 'Fixed rules')).toBeEnabled(); });
test('VL-E-01 the list of services cannot be had: why, try again, and the rules run', async ({ lab, page }) => {
  const options = lab.server.doors.options; lab.server.doors.options = () => ({ ok: false, code: 'UNAVAILABLE' }); await lab.give({ transcript: said() }); await lab.open('feedback');
  await expect(page.getByText(/AI services are not known/)).toBeVisible(); await expect(tick(page, 'Fixed rules')).toBeEnabled(); lab.server.doors.options = options; await page.getByRole('button', { name: 'Try again' }).click(); await expect(tick(page, 'Text model on Groq')).toBeEnabled(); await expect(page.getByText(/AI services are not known/)).toBeHidden();
});
test('VL-E-01 nothing ticked: it is said', async ({ lab, page }) => { await lab.give({ transcript: said() }); await lab.open('feedback'); await run(page).click(); await expect(page.getByText('Tick at least one provider first.')).toBeVisible(); });

test('VL-E-02, 03 every part, a line per child with its exact words, and dropped lines with the reason', async ({ lab, page }) => {
  realServer(lab); await lab.give({ transcript: said() }); await lab.open('feedback'); await tick(page, 'Text model on Groq').check(); await run(page).click(); const card = result(page, 'Text model on Groq');
  await expect(part(card, 'For the coach')).toContainText('The warm up was too long.'); await expect(part(card, 'For parents')).toContainText('The children enjoyed the forward roll.'); await expect(part(card, 'Next step')).toContainText('You will do cartwheels.'); await expect(part(card, 'Not sure about')).toContainText('It is not clear how long the warm up was.');
  const child = part(card, 'Each child').getByRole('listitem'); await expect(child).toHaveCount(1); await expect(child).toContainText('Mira'); await expect(child).toContainText('“Mira was brave on the beam.”');
  const dropped = part(card, 'Dropped lines'); await expect(dropped).toContainText('sang a song'); await expect(dropped).toContainText('Its words are not in the transcript'); await expect(part(card, 'Each child')).not.toContainText('sang');
  await expect(part(card, 'Kept back, not sent to an AI')).toContainText('Kabir hit Zoya on the head.');
});
test('VL-E-05, 06, 07 what is shown is the caught request, letter by letter, with every part, no name and no key', async ({ lab, page }) => {
  const caught = realServer(lab); await lab.give({ transcript: said() }); await lab.open('feedback'); await tick(page, 'Text model on Groq').check(); await tick(page, 'Text model on Cloudflare').check(); await run(page).click(); await expect(page.getByRole('article', { name: /^Result of/ })).toHaveCount(2);
  for (const [name, host] of [['Text model on Groq', 'groq'], ['Text model on Cloudflare', 'cloudflare']] as const) {
    const card = result(page, name), call = caught.find(c => c.url.includes(host))!; await expect(part(card, 'For the coach')).toBeVisible(); await open(card);
    expect(await part(card, 'Complete request').textContent()).toBe(call.body); await expect(card).toContainText(`${call.method} ${call.url.replace(ENV.CLOUDFLARE_ACCOUNT_ID!, '…')}`);
    const body = JSON.parse(call.body), material = JSON.parse(body.messages[1].content); expect(await part(card, 'Instruction').textContent()).toBe(body.messages[0].content); expect(await part(card, 'Transcript as it was sent').textContent()).toBe(material.words); expect(material.words).toContain('Child A was brave');
    await expect(part(card, 'My inputs as they were sent')).toContainText('Gymnastics'); await expect(part(card, 'Answer form')).toContainText('json_schema'); await expect(card).toContainText(`Model: ${body.model}`); await expect(part(card, 'Settings')).toContainText('temperature');
    expect(await part(card, 'Raw answer').textContent()).toContain('sang a song'); await expect(part(card, 'What our checks removed')).toContainText('sang a song'); await expect(card).toContainText(`${new TextEncoder().encode(call.body).length} bytes`); await expect(card).toContainText(/Time: \d/); await expect(part(card, 'Who the labels are')).toContainText('Child A is Mira on this phone');
    await expect(card).toContainText('The key travels in a header and is never shown.'); const shown = (await card.textContent())!; expect(shown).not.toMatch(/cf-token|groq-key|acc0000/); for (const c of caught) expect(c.body).not.toMatch(/mira|kabir|zoya/i);
  }
});
test('VL-E-06, 14 a run that failed: plain words, what was sent stays readable, run again', async ({ lab, page }) => {
  const caught = realServer(lab, () => new Response('{"error":"busy"}', { status: 429 })); await lab.give({ transcript: said() }); await lab.open('feedback'); await tick(page, 'Text model on Groq').check(); await tick(page, 'Fixed rules').check(); await run(page).click();
  const card = result(page, 'Text model on Groq'); await expect(card).toContainText('The service is full just now.'); await expect(part(result(page, 'Fixed rules'), 'For the coach')).toBeVisible(); await expect(part(card, 'Kept back, not sent to an AI')).toContainText('Kabir hit Zoya'); await open(card);
  expect(await part(card, 'Complete request').textContent()).toBe(caught[0].body); expect(await part(card, 'Raw answer').textContent()).toBe('{"error":"busy"}');
  realServer(lab); await card.getByRole('button', { name: 'Run again' }).click(); await expect(page.getByRole('article', { name: /^Result of Text model on Groq/ })).toHaveCount(2); await expect(part(result(page, 'Text model on Groq').first(), 'For the coach')).toBeVisible(); await expect(card.last()).toContainText('The service is full');
});
test('VL-E-14 no copy of what was sent: it says "not known", never "nothing"', async ({ lab, page }) => {
  lab.server.doors.feedback = () => ({ drop: true }); await lab.give({ transcript: said() }); await lab.open('feedback'); await tick(page, 'Text model on Groq').check(); await run(page).click(); const card = result(page, 'Text model on Groq'); await expect(card).toContainText('No connection.'); await open(card); await expect(card).toContainText('Not known here'); await expect(card).not.toContainText('Nothing was sent');
  lab.server.doors.feedback = () => ({ ok: false, code: 'LIMIT', left: lab.server.left }); await card.getByRole('button', { name: 'Run again' }).click(); const second = card.first(); await expect(second).toContainText('used up'); await open(second); await expect(second).toContainText('Nothing was sent to a service.');
});
test('VL-E-14 a running request can be stopped; a second press starts nothing', async ({ lab, page }) => {
  lab.server.doors.feedback = after(Infinity, { ok: false, code: 'FULL' }); await lab.give({ transcript: said() }); await lab.open('feedback'); await tick(page, 'Text model on Groq').check(); await run(page).click(); const card = result(page, 'Text model on Groq'); await expect(card).toContainText('Working…'); await expect(page.locator('#panel-feedback').getByRole('button', { name: /Running/ })).toBeFocused();
  await page.locator('#panel-feedback').getByRole('button', { name: /Running/ }).click(); await card.getByRole('button', { name: 'Stop' }).click(); await expect(card).toContainText('You stopped this run.'); await expect(run(page)).toBeVisible(); expect(lab.server.calls.filter(c => c.door === 'feedback')).toHaveLength(1);
});
test('another transcript: its own results only; corrected words are the ones used, and an older run says so', async ({ lab, page }) => {
  await lab.give({ transcript: said() }); await lab.give({ transcript: said('Zoya sang a song.', { id: 'tr-2', at: '2026-12-30T10:05:00.000Z', corrected: 'Zoya sang two songs.' }) }); await lab.give({ feedback: keptFeedback({ input: { words: SAID, inputs: INPUTS, instruction: null } }) }); await lab.give({ feedback: keptFeedback({ id: 'fb-2', transcript: 'tr-2', input: { words: 'Zoya sang a song.', inputs: INPUTS, instruction: null } }) }); await lab.open('feedback');
  await expect(page.getByRole('article', { name: /^Result of/ })).toHaveCount(1); await expect(page.getByText('The words were changed after this run.').filter({ visible: true })).toHaveCount(0); await page.locator('#pick').selectOption('tr-2'); await expect(page.getByText('The words were changed after this run.').filter({ visible: true })).toHaveCount(1); await expect(page.getByRole('article', { name: /^Result of/ })).toHaveCount(1);
  await tick(page, 'Fixed rules').check(); await run(page).click(); await expect(part(result(page, 'Fixed rules'), 'Each child')).toContainText('sang two songs');
});
test('VL-H-11 tags in names, answers and what was sent are text', async ({ lab, page }) => {
  page.on('dialog', () => { throw new Error('a tag was run'); }); const evil = '<img src=x onerror=alert(1)>', words = `${evil} was brave today.`, f = feedback(words);
  lab.server.doors.feedback = () => ({ ok: true, ...f, coach: [{ text: `<b>${evil}</b>`, quote: words, from: 0, to: words.length, child: null }], children: [{ text: evil, quote: words, from: 0, to: words.length, child: 0 }], dropped: [{ part: 'next', text: evil, quote: evil, why: 'NO_SOURCE' }], withheld: [{ quote: evil, why: 'ORDER' }], labels: [{ label: 'Child A', name: evil }], sent: [sent({ raw: evil, url: `https://x.example/${evil}`, body: JSON.stringify({ model: evil, messages: [{ role: 'system', content: evil }, { role: 'user', content: evil }] }) })] });
  await lab.give({ transcript: said(words), inputs: { ...INPUTS, names: ['<i>Mira</i>'] } }); await lab.open('feedback'); await tick(page, 'Text model on Groq').check(); await run(page).click(); const card = result(page, 'Text model on Groq'); await expect(part(card, 'For the coach')).toContainText(evil); await expect(part(card, 'Each child')).toContainText('<i>Mira</i>'); await open(card); await expect(part(card, 'Raw answer')).toHaveText(evil); expect(await page.locator('#panel-feedback :is(img,i,b)').count()).toBe(0);
});
test('no room on the phone: the result stays on the page and can be saved again', async ({ lab, page }) => {
  await lab.give({ transcript: said() }); await lab.open('feedback'); await tick(page, 'Fixed rules').check(); await page.evaluate(() => { const g = globalThis as any, put = IDBObjectStore.prototype.put; g.room = () => { IDBObjectStore.prototype.put = put; }; IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
  await run(page).click(); const card = result(page, 'Fixed rules'); await expect(part(card, 'For the coach')).toBeVisible(); await expect(card.getByText(/Not saved on this phone/)).toBeVisible(); await page.evaluate(() => (globalThis as any).room()); await card.getByRole('button', { name: 'Save again' }).click(); await expect(card.getByText(/Not saved on this phone/)).toBeHidden(); expect((await lab.stored()).feedback).toHaveLength(1);
});
for (const width of [320, 360, 390, 430, 1280]) test(`VL-I-05 ${width} wide: nothing cut off, nothing too small, no serious fault for a screen reader`, async ({ lab, page }) => {
  realServer(lab); await page.setViewportSize({ width, height: 800 }); await lab.give({ transcript: said(`${SAID} Donaudampfschifffahrtsgesellschaftskapitaenswitwenrentenversicherung.`) }); await lab.open('feedback'); await tick(page, 'Text model on Groq').check(); await tick(page, 'Fixed rules').check(); await run(page).click(); const card = result(page, 'Text model on Groq'); await expect(part(card, 'For the coach')).toBeVisible(); await open(card); await expect(part(card, 'Complete request')).toBeVisible();
  expect(await misfits(page)).toEqual([]); expect((await new AxeBuilder({ page }).analyze()).violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
});
test('VL-I-05 with the keyboard alone, and the end of a run is read out', async ({ lab, page }) => {
  await lab.give({ transcript: said() }); await lab.open('feedback'); await tick(page, 'Fixed rules').focus(); await page.keyboard.press('Space'); await run(page).focus(); await page.keyboard.press('Enter'); await expect(page.locator('#panel-feedback').getByRole('status')).toContainText('Finished: 1 of 1 gave a result.'); await expect(run(page)).toBeFocused();
  await result(page, 'Fixed rules').locator('summary').focus(); await page.keyboard.press('Enter'); await expect(result(page, 'Fixed rules')).toContainText('Nothing was sent.');
});
