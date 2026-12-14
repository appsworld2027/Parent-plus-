// 14.07 Professional progress report preview (module 15). The preview uses clearly fictional sample data and the label
// "Sample"; it can never be approved or reach a parent. Real cards stay per-child and approved-only (V4 S-27, CP-F14).
import { describe, expect, it } from 'vitest';
import { approveCard, parentCardText, sampleCardPreview, SAMPLE_LABEL } from '../../src/reports/childCard';

describe('14.07 report preview', () => {
  const p = sampleCardPreview({ month: '2026-12', academy: 'Little Strokes Studio', areas: ['line control', 'colour use'], known: ['line control', 'colour use'] });
  it('is labelled "Sample", uses a fictional child and fictional records', () => {
    expect(SAMPLE_LABEL).toBe('Sample');
    expect(p.label).toBe('Sample');
    expect(p.card.sample).toBe(true);
    expect(p.card.student).toBe('Sample child');
    expect(p.card.report.text).toMatch(/^Little Strokes Studio — December 2026 progress for Sample child/);
    expect(p.card.report.text).toMatch(/attended 7 of 8/);
    expect(p.card.report.text).toMatch(/line control/);
  });
  it('can never be approved and a parent never sees it', () => {
    expect(() => approveCard(p.card, p.facts, new Date('2026-12-14T03:30:00Z'))).toThrow(/sample/i);
    expect(parentCardText({ ...p.card, approvedAt: '2026-12-14T03:30:00.000Z' }, p.facts)).toBeNull();
  });
  it('is deterministic for the same input and carries no real child data (no input field takes a child)', () => {
    expect(sampleCardPreview({ month: '2026-12', academy: 'Little Strokes Studio', areas: ['line control', 'colour use'], known: ['line control', 'colour use'] })).toEqual(p);
    expect(sampleCardPreview({ month: '2026-12', academy: 'A', areas: [] }).card.report.text).toMatch(/practised/);
  });
  it('real cards are unchanged: approve then parent text works as before', () => {
    const real = { ...p.card, sample: undefined, student: 'Riya' };
    const approved = approveCard(real, p.facts, new Date('2026-12-14T03:30:00Z'));
    expect(parentCardText(approved, p.facts)).toBe(real.report.text);
  });
});

describe('14.07 hardening (QA #464)', () => {
  it('areas come only from the pack vocabulary (no free text); a bad month is a clear error, not a RangeError', async () => {
    const { getPack } = await import('../../src/curriculum');
    const p = sampleCardPreview({ month: '2026-12', academy: 'Studio', areas: ['Kabir Shah', 'line control'], known: getPack('drawing').observationDimensions });
    expect(p.card.report.text).not.toMatch(/Kabir/);
    expect(p.card.report.text).toMatch(/line control/);
    for (const month of ['2026-13', 'Dec', '', '2026-1']) expect(() => sampleCardPreview({ month, academy: 'Studio', areas: [], known: [] })).toThrow(/^Choose a month/);
  });
});
