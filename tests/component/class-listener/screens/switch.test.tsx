// @vitest-environment happy-dom
// The one switch for every AI of the summary, seen on the screens: what they offer and what the summary does can never differ (docs/product/class-listener/CONTRACT.md, decision 19a). Invented names only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const at = vi.hoisted(() => ({ off: null as string | null, drafts: null as string | null }));
vi.mock('../../../../listener/summary/switch', () => ({ get AI_OFF() { return at.off; }, get DRAFTS_OFF() { return at.drafts; } }));
import { Screens } from '../../../../listener/screens/index.tsx';
import { summarise } from '../../../../listener/summary';
import type { ClassSummaryAnswer, ClassSummaryRequest, Gate, Report } from '../../../../listener/core/types.ts';
import { aisOf, type Cloud } from '../../../../listener/screens/cloud.tsx';
import { ID, info, kept, phone, summary } from '../../../class-listener/screens/standin.ts';
import { heard } from '../../../class-listener/summary/support';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); at.off = null; at.drafts = null; });
const tick = async () => { for (let i = 0; i < 25; i++) await act(async () => { await Promise.resolve(); }); };
const show = async (p: ReturnType<typeof phone>) => { await act(async () => { root.render(<Screens {...p} />); }); await tick(); };
const text = () => host.textContent ?? '', all = (role: string, name: RegExp) => [...host.querySelectorAll<HTMLElement>(`[role="${role}"]`)].filter(e => name.test(e.getAttribute('aria-label') ?? e.textContent ?? ''));
const press = async (role: string, name: RegExp) => { const [e] = all(role, name); expect(e, `${role} ${name} in: ${text().slice(0, 900)}`).toBeTruthy(); await act(async () => { e.click(); }); await tick(); };
const CLOUD = [/^Gemma 4/, /^GPT-OSS/], RULES = /^Fixed rules, no AI/, LEAVES = 'words of the class leave this phone as text', ON = (e: HTMLElement) => e.getAttribute('aria-checked') === 'true', GREY = (e: HTMLElement) => e.getAttribute('aria-disabled') === 'true';
/** Both cloud AIs can write, so that a default on either of them would be chosen and seen here. */
const signedIn = () => { const p = phone({ signedIn: true, files: kept({ 'summary-shruti-rules.json': JSON.stringify(summary()) }) }), ask = p.gate.cloud; p.gate.cloud = async () => { const r = await ask(); return 'ok' in r ? r : { ...r, ais: r.ais.map(a => ({ ...a, ready: true, why: null })) }; }; return p; };
/** The two places where an AI can be chosen. */
const PLACES: [string, () => Promise<void>][] = [['Start class', () => press('button', /^Start class$/)], ['a class that is over', async () => { await press('button', /^Open Tuesday/); await press('button', /^Write it with another AI$/); }]];

describe.each(PLACES)('%s', (_name, go) => {
  it('on: says that text leaves, names hidden, invented names and adults only, before anything can be tapped; the rules are chosen', async () => {
    const p = signedIn(), words = vi.spyOn(p.gate, 'words'); await show(p); await go();
    expect(text()).toContain(LEAVES); expect(text()).toMatch(/names hidden/); expect(text()).toMatch(/invented names and adults only/i); expect(host.innerHTML.indexOf(LEAVES)).toBeLessThan(host.innerHTML.indexOf('Gemma 4'));
    expect(ON(all('radio', RULES)[0])).toBe(true); expect(CLOUD.every(c => GREY(all('radio', c)[0]))).toBe(true); expect(p.called('cloud')).toEqual([]); expect(words).not.toHaveBeenCalled();
    await press('button', /^Use a cloud AI$/); expect(CLOUD.map(c => GREY(all('radio', c)[0]))).toEqual([false, false]); expect(CLOUD.map(c => ON(all('radio', c)[0]))).toEqual([false, false]); expect(ON(all('radio', RULES)[0])).toBe(true); expect(text()).toContain(LEAVES);
    await press('radio', CLOUD[0]); expect(ON(all('radio', CLOUD[0])[0])).toBe(true); expect(words).not.toHaveBeenCalled();
  });
  it('on: names everything that leaves, when it leaves, and the one way that sound does', async () => {
    await show(signedIn()); await go(); const notice = host.querySelector('[aria-label="Before you choose a cloud AI"]')?.textContent ?? '';
    for (const part of ['picked words of the class', 'about one sentence in twelve, at most 90 in a class', 'A moment where something may be wrong stays here', 'the app can miss one, and then those words may go too', 'A first success may go, like other words of the class.', 'the listed names hidden', 'the class name, the plan, the skills and the language', 'our server', 'as soon as the class has ended', 'without asking you again', '“Child A” stands in their place', 'If no words were heard at first, they go after you tap “Write the words from the recording”', 'Sound never leaves, except a piece you send in Compare.', 'With “Fixed rules, no AI” nothing leaves.']) expect(notice).toContain(part);
    expect(notice).not.toMatch(/left out|sees as important/); for (const c of CLOUD) { const row = all('radio', c)[0].textContent; expect(row).toContain('Class text leaves the phone, with listed names hidden.'); expect(row).not.toMatch(/Sound/); expect(row).toContain('Experiment'); } expect(all('radio', RULES)[0].textContent).not.toContain('Experiment');
  });
  it('off: every AI is grey with the reason, also for somebody who is signed in, and nothing is said to leave', async () => {
    at.off = 'Not switched on yet.'; await show(signedIn()); await go(); expect(all('button', /^(?:Use a cloud AI|Sign in|Sign out)$/)).toEqual([]); expect(host.querySelector('[aria-label="Before you choose a cloud AI"]')).toBeNull();
    for (const c of [...CLOUD, /^The phone’s own AI/]) { const e = all('radio', c)[0]; expect(GREY(e)).toBe(true); expect(e.textContent).toContain('Not switched on yet.'); } expect(text()).not.toContain(LEAVES);
    await press('radio', CLOUD[0]); expect(ON(all('radio', CLOUD[0])[0])).toBe(false); expect(ON(all('radio', RULES)[0])).toBe(true); expect(GREY(all('radio', RULES)[0])).toBe(false);
  });
});
it('the text leaves only with the tap on Write, and only once', async () => {
  const p = signedIn(), sent: ClassSummaryRequest[] = [], words: Gate['words'] = async r => { sent.push(r); return { ok: false, code: 'LIMIT' }; }; p.gate.words = words; p.summarise = summarise; p.hearing.transcript = async () => heard('very good mira straight legs', 'kabir gir gaya');
  await show(p); await PLACES[1][1](); await press('button', /^Use a cloud AI$/); await press('radio', CLOUD[0]); expect(sent).toEqual([]);
  await press('button', /^Write with Gemma 4/); for (let i = 0; i < 100 && !text().includes('Asked: Gemma 4'); i++) await act(async () => { await new Promise(done => { setTimeout(done, 10); }); }); await tick();
  expect(sent).toHaveLength(1); expect(JSON.stringify(sent)).not.toMatch(/mira|kabir|gir gaya/i); expect(text()).toContain('used up'); expect(text()).toContain('Written by: Fixed rules, no AI');
});
it('signed out meanwhile: the screen says that nothing was sent', async () => {
  const p = signedIn(); p.gate.words = async () => ({ ok: false, code: 'SIGN_IN' }); p.summarise = summarise; p.hearing.transcript = async () => heard('very good mira straight legs');
  await show(p); await PLACES[1][1](); await press('button', /^Use a cloud AI$/); await press('radio', CLOUD[0]); await press('button', /^Write with Gemma 4/); for (let i = 0; i < 100 && !text().includes('Asked: Gemma 4'); i++) await act(async () => { await new Promise(done => { setTimeout(done, 10); }); }); await tick();
  await press('button', /^See what was sent$/); expect(text()).toContain('Prepared, not sent'); expect(text()).not.toMatch(/Sent \d/); expect(text()).toContain('Child A');
});
describe('an AI writes again: what left before is still told and counted', () => {
  const NO_SIGN_IN: ClassSummaryAnswer = { ok: false, code: 'SIGN_IN' };
  it.each<[string, ClassSummaryAnswer]>([
    ['sent and answered, then the sign-in ran out', { ok: true, engine: 'x', lines: [], dropped: [], sent: 'first text that left', ms: 5, left: 3 }],
    ['the server refused the sign-in, then there is none', { ...NO_SIGN_IN, sent: 'first text that left' }],
  ])('%s', async (_name, first) => {
    const p = signedIn(), answers = [first, NO_SIGN_IN, NO_SIGN_IN, { ...NO_SIGN_IN, sent: 'second text that left' } as ClassSummaryAnswer]; let asked = 0; p.gate.words = async () => answers[asked++]; p.summarise = summarise; p.hearing.transcript = async () => heard('very good mira straight legs');
    const again = async (n: number) => { if (!all('button', /^Write with Gemma 4/).length) await press('button', /^Write it with another AI$/); await press('button', /^Write with Gemma 4/); for (let i = 0; i < 100 && (asked < n || text().includes('is writing the summary')); i++) await act(async () => { await new Promise(done => { setTimeout(done, 10); }); }); await tick(); expect(asked).toBe(n); if (!text().includes('Request 1 of')) await press('button', /^See what was sent$/); };
    const report = () => JSON.parse(p.files.get(`${ID}/report.json`)!) as Report;
    await show(p); await PLACES[1][1](); await press('button', /^Use a cloud AI$/); await press('radio', CLOUD[0]);
    await again(1); expect(text()).toContain('Request 1 of 1'); expect(report().requests).toBe(1); const { bytes } = report(); expect(bytes).toBeGreaterThan(0);
    for (const n of [2, 3]) { // the third write neither doubles the first request nor gathers those that never left
      await again(n); expect(text()).toContain('first text that left'); expect(text()).toMatch(/Request 1 of 2.*Sent \d.*Request 2 of 2.*Prepared, not sent/); expect(text()).not.toContain('Request 3'); expect(report()).toMatchObject({ requests: 1, bytes });
    }
    await again(4); expect(text()).toMatch(/Request 1 of 2.*first text that left.*Request 2 of 2.*second text that left/); expect(text()).not.toContain('Prepared, not sent'); expect(report().requests).toBe(2);
  });
});
it('switch and screen say the same, whatever the cloud and the phone offer', async () => {
  const own = { id: 'phone-ai', ready: true, why: null, runsAs: null, stays: 'phone', cost: 'free', languages: [] } as const, cloud = { state: 'in', ais: (['groq-feedback', 'cloudflare-feedback'] as const).map(id => ({ ...own, id, stays: 'leaves' })), say: null } as unknown as Cloud, ready = () => aisOf(cloud, { ...own, languages: [] }).filter(a => a.ready).map(a => a.id).sort();
  expect(ready()).toEqual(['cloudflare-feedback', 'groq-feedback', 'phone-ai', 'rules']);
  at.off = 'Not switched on yet.'; expect(ready()).toEqual(['rules']); const words = vi.fn(); for (const ai of ['groq-feedback', 'cloudflare-feedback', 'phone-ai'] as const) expect((await summarise(info({ ai }), heard('very good mira'), ai, { words } as unknown as Gate)).note).toContain('Not switched on yet.'); expect(words).not.toHaveBeenCalled();
});
describe('as it is delivered', () => {
  const PARENT = 'Drafts for parents', open = async (lines = summary().lines, more: Partial<ReturnType<typeof summary>> = {}) => {
    const real = await vi.importActual<typeof import('../../../../listener/summary/switch')>('../../../../listener/summary/switch'); at.off = real.AI_OFF; at.drafts = real.DRAFTS_OFF; expect([at.off, at.drafts].every(Boolean)).toBe(true);
    const p = phone({ signedIn: true, files: kept({ 'summary-shruti-rules.json': JSON.stringify({ ...summary(), ...more, lines }) }) }); await show(p); await press('button', /^Open Tuesday/); return p;
  };
  it('no draft: one plain line with the reason, and no empty heading', async () => { await open(summary().lines.filter(l => l.part !== 'parent')); expect(text()).toContain(at.drafts!); expect(all('heading', new RegExp(PARENT))).toEqual([]); expect(text()).not.toContain('A child gets a draft only'); });
  it('a saved summary that holds drafts is drawn as before', async () => { await open(); expect(all('heading', new RegExp(PARENT))).toHaveLength(1); expect(text()).toContain('Draft for Mira'); expect(text()).not.toContain(at.drafts!); });
  it('Compare keeps its own sign-in', async () => { const p = phone({ files: kept({ 'summary-shruti-rules.json': JSON.stringify(summary()) }) }); at.off = 'off'; await act(async () => { root.render(<Screens {...p} Compare={() => null} />); }); await tick(); await press('button', /^Open Tuesday/); await press('tab', /^Compare$/); expect(all('button', /^Sign in to compare$/)).toHaveLength(1); });
});
