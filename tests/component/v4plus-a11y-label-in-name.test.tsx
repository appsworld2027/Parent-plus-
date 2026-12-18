// @vitest-environment happy-dom
// WCAG 2.5.3 Label in Name (axe rule label-content-name-mismatch, serious), found by the real-browser axe pass
// (testing/v4plus/e2e/a11y-axe.e2e.ts): when a control shows an eyebrow or a lead-in before its title, its accessible name
// must still contain everything it shows, or a voice-control user who says what they read cannot activate it.
// happy-dom has no layout, so axe's own rule cannot judge here; this checks the same containment directly.
// Fictional data only.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { buildContext, composeFeed } from '../../src/experience';
import { TodayFeed } from '../../src/experience/ui';
import { derivePersona } from '../../src/persona';
import { getPack } from '../../src/curriculum';
import { buildRoadmap } from '../../src/teaching';
import { RoadmapStudio } from '../../src/space/ui';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
// Every labelled control or row whose label is meant to name its visible text must contain that text.
function mismatches(markup: string, pick: (label: string) => boolean) {
  document.body.innerHTML = markup;
  const bad: string[] = [];
  document.querySelectorAll<HTMLElement>('[aria-label]').forEach(el => {
    const label = el.getAttribute('aria-label') ?? '';
    if (!pick(label) || !el.matches('[role=button],button')) return;
    const visible = (el.textContent ?? '').replace(/[▦→]/g, '');
    if (!norm(label).includes(norm(visible))) bad.push(`"${label}" does not contain "${visible}"`);
    // Browsers join the text of separate blocks with nothing between them ("MINTexture"), which axe reads as one word that no
    // sensible label can contain, so a whitespace-only block (WordBreak) sits between the text blocks of such a control.
    const blocks = Array.from(el.querySelectorAll<HTMLElement>('[dir=auto]')).filter(b => !b.querySelector('[dir=auto]'));
    let prev: HTMLElement | null = null, separated = false;
    for (const b of blocks) {
      const text = b.textContent ?? '';
      if (!/[\p{L}\p{N}]/u.test(text)) { separated = true; continue; } // a whitespace-only block (WordBreak) or a glyph separates the words
      if (prev && !separated && !/\s$/.test(prev.textContent ?? '') && !/^\s/.test(text)) bad.push(`"${label}": text block "${prev.textContent}" runs into "${text}"`);
      prev = b; separated = false;
    }
  });
  return bad;
}
const feed = composeFeed(buildContext({ coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }), now: NOW, timezone: TZ,
  batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 0, behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft' }));
const idea = feed.sections.find(c => c.type === 'tryThis')!;

describe('label in name (WCAG 2.5.3)', () => {
  it('the next-class, Try This and first-batch celebration cards name the eyebrow and lead-in they show', () => {
    const markup = renderToStaticMarkup(<TodayFeed feed={{ ...feed, ribbon: undefined }} onAction={() => {}} onDismiss={() => {}} />); // FB18 B: the ribbon replaces the card, so look at the card without it
    const bad = mismatches(markup, l => /Peek at your plan|Your next class/.test(l) || l.includes(idea.title) && !l.startsWith('Not now') && !l.startsWith('Show fewer') || /set up/.test(l));
    expect(bad).toEqual([]);
    expect(document.querySelectorAll('button[aria-label*="Your next class"], button[aria-label*="Peek at your plan"]').length, 'next-class card found').toBeGreaterThan(0);
  });
  it('each roadmap row\'s plan button names the text it shows', () => {
    const pack = getPack('drawing');
        const roadmap = buildRoadmap({ pack, batchId: 'a1', sessions: ananya.sessions, now: NOW, timezone: TZ });
    const markup = renderToStaticMarkup(<RoadmapStudio pack={pack} roadmap={roadmap} batchName="Little Strokes" onApprove={vi.fn()} onOpenPlan={vi.fn()} />);
    expect(markup).toContain('session plan for');
    expect(mismatches(markup, l => /^Open .*plan for/.test(l))).toEqual([]);
  });
});
