// @vitest-environment happy-dom
// G+4 evidence (lane P195; placed here because only the component config maps react-native): axe-core accessibility rules on server-rendered V4+ screens (jsdom-class DOM, no layout engine).
// Scope and limits, stated plainly: structural rules only (names, roles, labels, ARIA validity, headings, landmarks,
// duplicate ids, lists). axe's colour-contrast rule needs real layout and is NOT run here; theme contrast is measured
// separately in tests/v4plus/theme.test.ts (>= 4.5:1) and a real-browser axe pass on the preview is NOT RUN (see gate doc).
// Fictional data only.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { getPack } from '../../src/curriculum';
import { V4_THEME } from '../../src/identity';
import { CoachingOverview } from '../../src/insights/ui';
import { overviewModel } from '../../src/insights/overview';
import { buildRoadmap } from '../../src/teaching';
import { PlanStudio, RoadmapStudio } from '../../src/space/ui';
import { ananya, NOW, session, TZ, addDays } from '../v4plus/fixtures';

const taught = Array.from({ length: 10 }, (_, i) => session('a1', addDays('2026-11-02', i * 2), '16:00', 60, 'completed'));
const screens: [string, () => string][] = [
  ['coaching overview (5.07, 5.08)', () => renderToStaticMarkup(React.createElement(CoachingOverview, { enabled: true, theme: V4_THEME, input: { now: NOW, timezone: TZ, batches: ananya.batches, sessions: [...taught, ...ananya.sessions], parentConnections: [], attendance: [], enrolments: [], fees: [] } }))],
  ['plan studio (drawing)', () => renderToStaticMarkup(React.createElement(PlanStudio, { pack: getPack('drawing'), batches: [{ id: 'a1', name: 'Little Strokes' }], minutes: 60, onUse: vi.fn() }))],
  ['plan studio (gymnastics, gated)', () => renderToStaticMarkup(React.createElement(PlanStudio, { pack: getPack('gymnastics'), batches: [{ id: 'g1', name: 'Tumble Tots' }], minutes: 45, equipment: ['open floor space'], onUse: vi.fn() }))],
  ['roadmap studio (drawing)', () => renderToStaticMarkup(React.createElement(RoadmapStudio, { pack: getPack('drawing'), roadmap: buildRoadmap({ pack: getPack('drawing'), batchId: 'a1', sessions: ananya.sessions, now: NOW, timezone: TZ }), batchName: 'Little Strokes', onApprove: vi.fn(), onOpenPlan: vi.fn() }))],
];

// G+4 finding F2 (best-practice, moderate, not a WCAG A/AA failure): with no plan (gated pack) PlanStudio jumps from the page
// heading (level 1) to H3 sections (src/space/PlanStudio.tsx lines 60 and 62). Listed so it cannot grow silently; delete this
// entry when the heading level is fixed (the test then fails until you do).
const KNOWN: Record<string, string[]> = { 'plan studio (gymnastics, gated)': ['heading-order: Heading levels should only increase by one (1)'] };
async function run(html: string) {
  document.body.innerHTML = `<main aria-label="screen">${html}</main>`;
  return axe.run(document.body, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }, rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
}
describe('G+4 axe: V4+ screens have no violations', () => {
  it('overview model for the fixture really has content to check', () => {
    expect(overviewModel({ now: NOW, timezone: TZ, batches: ananya.batches, sessions: [...taught, ...ananya.sessions], parentConnections: [], attendance: [], enrolments: [], fees: [] })).toBeTruthy();
  });
  it.each(screens)('%s', async (_name, render) => {
    const html = render();
    expect(html.length).toBeGreaterThan(200);
    const r = await run(html);
    expect(r.passes.length, 'axe ran rules').toBeGreaterThan(5);
    expect(r.violations.map(v => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual(KNOWN[_name] ?? []);
    // no WCAG A/AA violation anywhere, known or not
    expect(r.violations.filter(v => v.tags.some(t => /^wcag2(1)?a{1,2}$/.test(t)))).toEqual([]);
  });
});
