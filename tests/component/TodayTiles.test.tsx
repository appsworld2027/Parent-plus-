import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TodayTiles, MetricDefinition } from '../../src/today/TodayTiles';
import { feesMetric, attendanceMetric } from '../../src/today/todayTiles';

const ok = feesMetric([{ amount_paise: 100000, paid_paise: 50000, voided_at: null } as never], 'December 2026');
describe('Today tiles and Next class hero', () => {
  it('renders one button per tile, Fees first, with its value and title', () => {
    const h = renderToStaticMarkup(<TodayTiles metrics={[ok, attendanceMetric()]} next={null} onMetric={() => {}} onOpenClass={() => {}} />);
    expect(h).toContain('50%'); expect(h).toContain('Fees collected');
    expect(h).toContain('Not available'); expect(h).toContain('Attendance');
    expect(h.indexOf('Fees collected')).toBeLessThan(h.indexOf('Attendance'));
    expect(h).not.toContain('Next class');
  });
  it('renders the Next class hero with an Open button', () => {
    const h = renderToStaticMarkup(<TodayTiles metrics={[]} next={{ id: 's', batchName: 'Colour Explorers', label: 'Mon 30 Nov 16:00' }} onMetric={() => {}} onOpenClass={() => {}} />);
    expect(h).toContain('Next class · Mon 30 Nov 16:00'); expect(h).toContain('Colour Explorers'); expect(h).toContain('>Open<');
  });
  it('Definition view shows definition, source records and, when unavailable, why', () => {
    const d = renderToStaticMarkup(<MetricDefinition metric={ok} onOpenSource={() => {}} />);
    expect(d).toContain('Definition'); expect(d).toContain('Source records'); expect(d).toContain('Open source records');
    const n = renderToStaticMarkup(<MetricDefinition metric={attendanceMetric()} onOpenSource={() => {}} />);
    expect(n).toContain('not available yet');
  });
});
