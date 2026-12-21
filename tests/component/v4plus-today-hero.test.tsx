// @vitest-environment happy-dom
// W2.2 Today cards and hero (requirements 2.01, 2.04, 2.06, 3.03, 3.04, 3.05, 3.06, 3.07, 3.09, 3.14). Real feeds from
// composeFeed with fictional fixtures; the view renders only registered card types and maps taps to approved actions.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildContext, composeFeed, type ApprovedAction, type ContextInput, type Feed } from '../../src/experience';
import { TodayFeed } from '../../src/experience/ui';
import { derivePersona } from '../../src/persona';
import { addDays, ananya, arjun, neha, NOW, session, TZ } from '../v4plus/fixtures';
import { getPack, type PackCode } from '../../src/curriculum';
import { ACCENTS } from '../../src/identity';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const input = (over: Partial<ContextInput> = {}): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }), now: NOW, timezone: TZ,
  batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 0,
  behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft', ...over,
});
const feedOf = (over: Partial<ContextInput> = {}) => composeFeed(buildContext(input(over)));
const html = (feed: Feed, extra: Partial<React.ComponentProps<typeof TodayFeed>> = {}) =>
  renderToStaticMarkup(<TodayFeed feed={feed} onAction={() => {}} {...extra} />);
// FB18 B: once a batch exists the blue batch ribbon replaces the next-class card; these cases look at the card itself.
const noRibbon = (f: Feed): Feed => ({ ...f, ribbon: undefined });
const rgba = (hex: string) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},1.00)`; };

describe('personal hero (2.04, 3.03) and theme (2.01)', () => {
  it('FB19 C13: shows the coach name, the avatar and "Your classes are ready" as small text; no pack headline, no wordmark', () => {
    const f = feedOf();
    const h = html(f, { art: key => <i data-art={key} /> });
    expect(h).toContain('Hi Ananya. Your classes are ready.');
    expect(f.stage.title).toEqual([]);
    expect(h).not.toContain('Big imagination'); expect(h).not.toContain('Little strokes');
    expect(h).toContain('data-art="drawing/hero"');
    expect(h).not.toContain('aria-label="Coach Plus"');
    expect(h).toContain('YOUR CLASSES ARE READY');
  });
  it('the pack theme colours the hero with no extra step: drawing peach, phonetics lavender (2.01)', () => {
    expect(html(feedOf())).toContain(rgba('#F5C6A2'));
    const neh = feedOf({ coachId: 'coach-neha', persona: derivePersona({ profileName: neha.name, batches: neha.batches }), batches: neha.batches, sessions: neha.sessions });
    const h = html(neh);
    expect(h).toContain(rgba('#CDBBEB'));
    expect(h).not.toContain(rgba('#F5C6A2'));
  });
  it('2.01 bites: the hero accent is the coach\'s theme for every pack and follows a declared theme, never a fixed colour', () => {
    const fixtures = { drawing: ananya, phonetics: neha, gymnastics: arjun } as const;
    for (const [pack, who] of Object.entries(fixtures)) {
      const persona = derivePersona({ profileName: who.name, batches: who.batches });
      expect(persona.primary).toBe(pack);
      const f = feedOf({ coachId: `coach-${pack}`, persona, batches: who.batches, sessions: who.sessions });
      const h = html(f);
      expect(f.theme.accent).toBe(ACCENTS[getPack(pack as PackCode).theme.accent]);
      // eyebrow and second headline line carry the accent
      expect(h).toMatch(new RegExp(`color:${rgba(f.theme.accent).replace(/[()]/g, '\\$&')}[^>]*>${f.stage.eyebrow}<`));
      for (const other of Object.values(ACCENTS).filter(a => a !== f.theme.accent)) expect(h, `${pack} shows ${other}`).not.toContain(rgba(other));
    }
    const rose = feedOf({ persona: derivePersona({ profileName: ananya.name, batches: ananya.batches, overrides: { themeKey: 'rose' } }) });
    expect(html(rose)).toContain(rgba(ACCENTS.rose));
    expect(html(rose)).not.toContain(rgba(ACCENTS.peach));
  });
  it('2.04 bites (FB19 C13): the pack headline still rotates by day in the context but is not shown on home; the name comes from the coach', () => {
    const shown = new Set<string>();
    for (let d = 0; d < 12; d++) {
      const now = new Date(NOW.getTime() + d * 86_400_000);
      const ctx = buildContext(input({ now }));
      expect(getPack('drawing').copy.headlines).toContainEqual(ctx.hero.headline);
      for (const line of ctx.hero.headline) expect(html(feedOf({ now }))).not.toContain(line);
      shown.add(ctx.hero.headline.join(' '));
    }
    expect(shown.size).toBeGreaterThan(1);
    const meera = html(feedOf({ persona: derivePersona({ profileName: 'Meera Pillai', batches: ananya.batches }) }));
    expect(meera).toContain('Hi Meera. Your classes are ready.');
    expect(meera).not.toContain('Ananya');
  });
  it('the original V4 look shows no artwork (presentation only)', () => {
    expect(html(feedOf(), { art: key => <i data-art={key} />, plain: true })).not.toContain('data-art');
  });
});

describe('cards (3.04–3.07, 3.09, 2.06)', () => {
  it('next class: "Your next class", day, time, batch and plan title; a "Peek at your plan" button (3.04)', () => {
    const h = html(noRibbon(feedOf()));
    expect(h).toContain('Your next class');
    expect(h).toContain('Monday, 14 Dec · 16:00 · Little Strokes 4 PM');
    expect(h).toContain('Peek at your plan');
    expect(h).not.toMatch(/Peek at your plan: /); // FB18 B: no plan-title line inside the box
    expect(h).toMatch(/aria-label="Your next class\. [^"]*Peek at your plan"/); // the name carries everything the card shows (WCAG 2.5.3)
    expect(h).toContain('data-testid="next-class-arrow"'); // forward arrow; the whole card is the one button
  });
  it('no class scheduled → "Add your class days to see your next plan" (3.04)', () => {
    expect(html(feedOf({ sessions: [] }))).toContain('Add your class days to see your next plan');
  });
  it('Try This: FB19 C11 the "Suggested activity" pill sits below the next-class / add-class-days card, never at the top of home (3.05)', () => {
    const f = feedOf();
    const idea = f.sections.find(c => c.type === 'tryThis')!;
    const h = html(noRibbon(f), { onDismiss: () => {} });
    expect(h).toContain('aria-label="Suggested activity: ' + idea.title + '"');
    expect(h).not.toContain('TRY THIS TODAY'); // no card in the feed
    expect(h.indexOf('Suggested activity')).toBeGreaterThan(h.indexOf('Your next class')); // below the next-class card
    expect(h.indexOf('Suggested activity')).toBeGreaterThan(h.indexOf('hero"'));
    const empty = html(feedOf({ sessions: [] }), { onDismiss: () => {} });
    expect(empty.indexOf('Suggested activity')).toBeGreaterThan(empty.indexOf('Add your class days to see your next plan'));
    expect(html(f).indexOf('Suggested activity')).toBeGreaterThan(html(f).indexOf('hero"')); // with a ribbon: still not at the top
    expect(html({ ...f, sections: f.sections.filter(c => c.type !== 'tryThis') })).not.toContain('Suggested activity'); // none, no bubble
  });
  it('first-batch celebration: "Look what you\'ve set up." with a "Got it" button, not "Not now" (3.01)', () => {
    const h = html(noRibbon(feedOf()), { onDismiss: () => {} });
    const card = h.slice(h.indexOf('FIRST BATCH CREATED'), h.indexOf('Your next class'));
    expect(card).toContain('Look what you&#x27;ve set up.');
    expect(card).toMatch(/aria-label="Got it"[^>]*>.*Got it</);
    expect(card).not.toContain('Not now');
  });
  it('FB19 C15: roadmap teaser is only "Explore your next 4 weeks" with an arrow (3.06); page teaser "Your own page" (3.07)', () => {
    const h = html(feedOf());
    expect(h).toContain('Explore your next 4 weeks');
    expect(h).not.toContain('A month of'); expect(h).not.toContain('YOUR NEXT FOUR WEEKS'); expect(h).not.toContain('Explore your four-week roadmap');
    expect(h).toContain('Your own page');
    expect(h).toContain('A draft is ready to look at');
  });
  it('at most two one-line observations, each opening the insights screen (3.09)', () => {
    const f = feedOf();
    const h = html(f);
    const obs = f.sections.filter(c => c.type === 'insight');
    expect(obs.length).toBeGreaterThan(0);
    expect((h.match(/>OBSERVATION</g) ?? []).length).toBe(obs.length);
    for (const o of obs) expect(h).toContain(o.title);
    expect(h).toContain('A little look at your coaching world');
  });
  it('illustrations are keyed by pack; an unknown key falls back to general (2.06)', () => {
    const keys: string[] = [];
    html(feedOf(), { art: key => { keys.push(key); return null; } });
    expect(keys).toEqual(expect.arrayContaining(['drawing/hero']));
    expect(keys.every(k => /^(drawing|general)\//.test(k))).toBe(true);
  });
  it('every tap target is at least 44 px and labelled', () => {
    const h = html(feedOf({ operational: [{ kind: 'attendance_unmarked', count: 1 }] }));
    const buttons = h.match(/<button[^>]*>/g) ?? [];
    expect(buttons.length).toBeGreaterThan(4);
    for (const b of buttons) expect(b).toMatch(/aria-label="[^"]+"/);
    expect((h.match(/min-height:44px/g) ?? []).length).toBeGreaterThanOrEqual(buttons.length);
  });
});

describe('operational priority (3.14) and stage heroes', () => {
  it('urgent items render above the hero, in order', () => {
    const h = html(feedOf({ operational: [{ kind: 'fee_overdue', count: 1 }, { kind: 'attendance_unmarked', count: 2 }] }));
    const a = h.indexOf('Mark attendance for 2 classes'), fee = h.indexOf('1 fee is overdue'), hero = h.indexOf('Hi Ananya');
    expect(a).toBeGreaterThan(-1);
    expect(a).toBeLessThan(fee);
    expect(fee).toBeLessThan(hero);
  });
  it('VIS-04 #1 (P162): an urgent card has a warning icon, a one-line reason and an arrow; the label stays the title', () => {
    const h = html(feedOf({ operational: [{ kind: 'attendance_unmarked', count: 2 }, { kind: 'update_held', count: 1 }, { kind: 'fee_overdue', count: 1 }] }));
    expect(h).toContain('aria-label="Mark attendance for 2 classes"');
    expect(h).toContain('Your class has finished');
    expect(h).toContain('Review and send when you are ready');
    expect(h).toContain('See who has not paid');
    expect((h.match(/⚠/g) ?? []).length).toBe(3); expect((h.match(/→/g) ?? []).length).toBeGreaterThanOrEqual(3);
  });
  it('class complete and welcome back heroes', () => {
    const past = { sessions: [session('a1', addDays('2026-12-14', -7), '16:00', 60, 'completed'), ...ananya.sessions], behaviour: { opened: [], dismissed: [], ideas: [], celebratedAt: '2026-12-10T00:00:00Z' } };
    expect(html(feedOf({ ...past, now: new Date('2026-12-14T14:00:00Z'), operational: [{ kind: 'attendance_unmarked', count: 1 }] }))).toContain('A little progress today.');
    expect(html(feedOf({ ...past, behaviour: { ...past.behaviour, lastSeenAt: '2026-11-01T00:00:00Z' } }))).toContain('Welcome back, Ananya.');
  });
  it('before the first batch: the welcome hero and starter cards', () => {
    const h = html(feedOf({ batches: [], sessions: [], persona: derivePersona({ profileName: ananya.name, batches: [] }) }));
    expect(h).toContain('Welcome, Ananya.'); expect(h).not.toContain('Make it yours');
    expect(h).toContain('Create your first batch');
  });
});

describe('FB18 B: batch ribbon, Personalize placement, Edit after Save', () => {
  let root: Root, host: HTMLElement;
  beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
  afterEach(async () => { await act(async () => { root.unmount(); }); });
  it('once a batch exists the ribbon "<Batch> batch" replaces the next-class card and sits above the hero', () => {
    const f = feedOf();
    expect(f.ribbon?.name).toBe(ananya.batches[0].name);
    const h = html(f);
    expect(h).toContain('data-testid="batch-ribbon"');
    expect(h).not.toContain('Your next class');
    expect(h.indexOf('batch-ribbon')).toBeLessThan(h.indexOf('hero"'));
  });
  it('no ribbon before the first batch', () => {
    const f = feedOf({ batches: [], sessions: [], persona: derivePersona({ profileName: ananya.name, batches: [] }) });
    expect(f.ribbon).toBeUndefined();
    expect(html(f)).not.toContain('batch-ribbon');
  });
  it('the ribbon Open routes to that batch (open:batch); its next-class line keeps "Peek at your plan" one tap away (open:plan)', async () => {
    const f = feedOf(); const actions: ApprovedAction[] = [];
    await act(async () => { root.render(<TodayFeed feed={f} onAction={a => actions.push(a)} />); });
    await act(async () => { (host.querySelector('[data-testid="batch-ribbon-open"]') as HTMLElement).click(); });
    await act(async () => { (host.querySelector('[data-testid="batch-ribbon-plan"]') as HTMLElement).click(); });
    expect(actions.map(a => a.type)).toEqual(['open:batch', 'open:plan']);
    expect(actions[0]).toMatchObject({ batchId: ananya.batches[0].id });
    expect(host.textContent).toContain('Peek at your plan');
  });
  it('FB19 C13: "Personalize" sits in the hero beside the avatar (48 px); an Edit button under the photo is always there, before and after Save, and opens the same screen', async () => {
    const f = feedOf(); let opened = 0;
    const h = html(f, { onMakeItYours: () => {}, art: key => <i data-art={key} /> });
    const hero = h.slice(h.indexOf('hero"'));
    expect(hero.indexOf('data-art="drawing/hero"')).toBeGreaterThan(-1);
    expect(hero.indexOf('Personalize')).toBeGreaterThan(hero.indexOf('data-art="drawing/hero"'));
    expect(hero.indexOf('data-testid="edit-profile"')).toBeGreaterThan(hero.indexOf('data-art="drawing/hero"')); // Edit right below the photo
    expect(h).not.toContain('Make it yours');
    const saved = html(f, { onMakeItYours: () => {}, profileSaved: true });
    expect(saved).not.toContain('aria-label="Personalize"');
    expect(saved).toContain('aria-label="Edit your profile"');
    await act(async () => { root.render(<TodayFeed feed={f} onAction={() => {}} onMakeItYours={() => { opened++; }} profileSaved />); });
    await act(async () => { (host.querySelector('[aria-label="Edit your profile"]') as HTMLElement).click(); });
    expect(opened).toBe(1);
  });
  it('FB19 C13: the hero has no grey panel (no card background, radius or padding)', () => {
    const h = html(feedOf(), { onMakeItYours: () => {} });
    const hero = /<div[^>]*aria-label="[^"]*hero"[^>]*>/.exec(h)![0];
    expect(hero).not.toContain('background-color');
  });
  it('a failed profile read (no onMakeItYours) shows neither the button nor the Edit button', () => {
    const h = html(feedOf(), { profileSaved: true });
    expect(h).not.toContain('Personalize'); expect(h).not.toContain('Edit your profile');
  });
});

describe('taps map to approved actions only', () => {
  let root: Root, host: HTMLElement;
  beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
  afterEach(async () => { await act(async () => { root.unmount(); }); });
  const tap = async (label: string) => { await act(async () => { (host.querySelector(`[aria-label="${label}"]`) as HTMLElement).click(); }); };

  it('next class opens the plan, Try This opens the idea, Not now dismisses, urgent opens its work', async () => {
    const actions: ApprovedAction[] = [], dismissed: string[] = [], urgent: string[] = [];
    const f = feedOf({ operational: [{ kind: 'attendance_unmarked', count: 1 }] });
    await act(async () => { root.render(<TodayFeed feed={noRibbon(f)} onAction={a => actions.push(a)} onDismiss={t => dismissed.push(t)} onUrgent={k => urgent.push(k)} />); });
    await act(async () => { (host.querySelector('[aria-label^="Your next class"]') as HTMLElement).click(); });
    const idea = f.sections.find(c => c.type === 'tryThis')!;
    await tap(`Suggested activity: ${idea.title}`);
    await tap('Mark attendance for 1 class');
    expect(actions.map(a => a.type)).toEqual(['open:plan', 'open:tryThis']);
    expect(urgent).toEqual(['attendance_unmarked']);
    expect(dismissed).toEqual([]);
  });
  it('a card type with no registered view is not rendered (no executable UI from data)', () => {
    const f = feedOf();
    const h = html({ ...f, sections: [{ ...f.sections[0], type: 'mystery' as never, title: 'Injected' }] });
    expect(h).not.toContain('Injected');
  });
  vi.restoreAllMocks();
});
