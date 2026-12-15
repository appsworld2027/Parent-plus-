// G+1 B1 (b, c): the plan and roadmap studios never throw during render; they show the gate reason instead. P145 repro:
// gymnastics, age unknown, stated kit ['open floor space'] (every template needs mats; some roadmap rows need more).
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { getPack } from '../../src/curriculum';
import { buildRoadmap } from '../../src/teaching';
import { PlanStudio, RoadmapStudio } from '../../src/space/ui';
import { NOW, TZ, weekly } from '../v4plus/fixtures';

const gym = getPack('gymnastics');
const text = (h: string) => h.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');

describe('studios render the gate reason instead of crashing', () => {
  it('PlanStudio: no plan, the Supervise reason, and Use this plan disabled', () => {
    let h = '';
    expect(() => { h = renderToStaticMarkup(<PlanStudio pack={gym} batches={[{ id: 'g1', name: 'Tumble Tots' }]} minutes={45} equipment={['open floor space']} onUse={vi.fn()} />); }).not.toThrow();
    expect(text(h)).toContain('Supervise closely');
    expect(h).toMatch(/aria-disabled="true"[^>]*aria-label="Add age and equipment to use this plan"|aria-label="Add age and equipment to use this plan"[^>]*aria-disabled="true"/);
  });
  it('RoadmapStudio: renders every row; rows the gate rules out are greyed with the reason', () => {
    const month = buildRoadmap({ pack: gym, batchId: 'g1', sessions: weekly('g1', [1, 3, 5], '16:00'), now: NOW, timezone: TZ, ageBand: '6-8' });
    let h = '';
    expect(() => { h = renderToStaticMarkup(<RoadmapStudio pack={gym} roadmap={month} batchName="Tumble Tots" equipment={['open floor space']} onApprove={vi.fn()} onOpenPlan={vi.fn()} />); }).not.toThrow();
    expect(text(h)).toContain('WEEK 1');
    expect(text(h)).toContain('Not for this group’s age or equipment yet');
  });
});
