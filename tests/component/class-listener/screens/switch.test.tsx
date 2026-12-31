// @vitest-environment happy-dom
// The one switch for every AI of the summary, seen on the screens: what they offer and what the summary does can never differ (docs/product/class-listener/CONTRACT.md, decision 19a). Invented names only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const at = vi.hoisted(() => ({ off: null as string | null }));
vi.mock('../../../../listener/summary/switch', () => ({ get AI_OFF() { return at.off; } }));
import { Screens } from '../../../../listener/screens/index.tsx';
import { summarise } from '../../../../listener/summary';
import type { ClassSummaryRequest, Gate } from '../../../../listener/core/types.ts';
import { aisOf, type Cloud } from '../../../../listener/screens/cloud.tsx';
import { info, kept, phone, summary } from '../../../class-listener/screens/standin.ts';
import { heard } from '../../../class-listener/summary/support';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); at.off = null; });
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
    for (const part of ['picked words of the class', 'the listed names hidden', 'the class name, the plan, the skills and the language', 'our server', 'as soon as the class has ended', 'without asking you again', 'Sound never leaves, except a piece you send in Compare.', 'With “Fixed rules, no AI” nothing leaves.']) expect(notice).toContain(part);
  });
  it('off: every AI is grey with the reason, also for somebody who is signed in, and nothing is said to leave', async () => {
    at.off = 'Not switched on yet.'; await show(signedIn()); await go(); await press('button', /^Use a cloud AI$/);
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
it('switch and screen say the same, whatever the cloud and the phone offer', async () => {
  const own = { id: 'phone-ai', ready: true, why: null, runsAs: null, stays: 'phone', cost: 'free', languages: [] } as const, cloud = { state: 'in', ais: (['groq-feedback', 'cloudflare-feedback'] as const).map(id => ({ ...own, id, stays: 'leaves' })), say: null } as unknown as Cloud, ready = () => aisOf(cloud, { ...own, languages: [] }).filter(a => a.ready).map(a => a.id).sort();
  expect(ready()).toEqual(['cloudflare-feedback', 'groq-feedback', 'phone-ai', 'rules']);
  at.off = 'Not switched on yet.'; expect(ready()).toEqual(['rules']); const words = vi.fn(); for (const ai of ['groq-feedback', 'cloudflare-feedback', 'phone-ai'] as const) expect((await summarise(info({ ai }), heard('very good mira'), ai, { words } as unknown as Gate)).note).toContain('Not switched on yet.'); expect(words).not.toHaveBeenCalled();
});
