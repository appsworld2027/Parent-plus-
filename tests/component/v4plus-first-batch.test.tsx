// @vitest-environment happy-dom
// VIS-04 #4: the first-batch card as the V4+ prototype draws it (gold-bordered highlight, "Got it" pill), with its states and
// accessibility. Fictional data only; no child content.
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { buildContext, composeFeed, type ContextInput } from '../../src/experience';
import { FirstBatchCard, FirstBatchCardState } from '../../src/experience/FirstBatchCard';
import { TodayFeed } from '../../src/experience/ui';
import { derivePersona } from '../../src/persona';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const input = (over: Partial<ContextInput> = {}): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }), now: NOW, timezone: TZ,
  batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 0, behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft', ...over,
});
const feed = composeFeed(buildContext(input()));
const card = feed.sections[0];
const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe('FirstBatchCard (VIS-04 #4)', () => {
  it('is an accent-bordered highlight (theme colour, never a fixed colour) card with the eyebrow, headline and a small "Got it" pill', () => {
    const h = html(<FirstBatchCard card={card} theme={feed.theme} onAction={() => {}} onDismiss={() => {}} />);
    expect(h).toContain('FIRST BATCH CREATED');
    expect(h).toContain('Look what you&#x27;ve set up.');
    expect(h).toMatch(new RegExp(`border-top-color:rgba\\(${parseInt(feed.theme.accent.slice(1, 3), 16)},${parseInt(feed.theme.accent.slice(3, 5), 16)},${parseInt(feed.theme.accent.slice(5, 7), 16)}`)); // prototype .celebrate border
    expect(h).toMatch(/aria-label="Got it"[^>]*>.*Got it</);
    expect(h).toContain('card-pill-action');
    expect(h).not.toContain('Not now');
  });
  it('is announced as one labelled region and every control is a labelled button of 44 px or more', () => {
    const h = html(<FirstBatchCard card={card} theme={feed.theme} onAction={() => {}} onDismiss={() => {}} />);
    expect(h).toContain('role="region"');
    expect(h).toContain('aria-label="First batch created: Look what you&#x27;ve set up."');
    expect(h).toContain('min-height:44px');
  });
  it('shows no "Got it" when the app cannot store it (offline-safe: nothing that would fail silently)', () => {
    const h = html(<FirstBatchCard card={card} theme={feed.theme} onAction={() => {}} />);
    expect(h).not.toContain('Got it');
  });
  it('loading, empty and error states use plain honest copy and never blame the coach', () => {
    expect(html(<FirstBatchCardState state="loading" theme={feed.theme} />)).toContain('aria-busy');
    expect(html(<FirstBatchCardState state="error" theme={feed.theme} />)).toContain('role="alert"');
    expect(html(<FirstBatchCardState state="loading" theme={feed.theme} />)).toContain('Getting your first batch ready…');
    expect(html(<FirstBatchCardState state="empty" theme={feed.theme} />)).toContain('Your setup summary appears after your first batch.');
    expect(html(<FirstBatchCardState state="error" theme={feed.theme} onRetry={() => {}} />)).toMatch(/Your setup summary could not load\..*Try again/);
  });
  it('TodayFeed renders it for the celebration and not for a retired one', () => {
    expect(html(<TodayFeed feed={feed} onAction={() => {}} />)).toContain('FIRST BATCH CREATED');
    const after = composeFeed(buildContext(input({ behaviour: { opened: [], dismissed: [], ideas: [], celebratedAt: '2026-12-13T10:00:00Z' } })));
    expect(html(<TodayFeed feed={after} onAction={() => {}} />)).not.toContain('FIRST BATCH CREATED');
  });
  it('"Got it" calls onDismiss with the celebration type', () => {
    const onDismiss = vi.fn();
    const root = document.createElement('div'); document.body.appendChild(root);
    act(() => { createRoot(root).render(<FirstBatchCard card={card} theme={feed.theme} onAction={() => {}} onDismiss={onDismiss} />); });
    act(() => { (root.querySelector('[aria-label="Got it"]') as HTMLElement).click(); });
    expect(onDismiss).toHaveBeenCalledWith('celebration');
  });
});
