import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-fixed' }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { MonthlyReportCard } from '../../src/reports/MonthlyReportCard';
const html = (stages?: string[]) => renderToStaticMarkup(<MonthlyReportCard academy="a" academyName="Fictional Academy" timezone="Asia/Kolkata" student="s" name="Fictional Ria" stages={stages} disabled={false} />);
describe('MonthlyReportCard stage chooser', () => {
  it('CC-09c approved stage names are offered as one-tap choices for the Next line', () => { const h = html(['Shaping with a plan', 'My own piece']); expect(h).toContain('aria-label="Use stage Shaping with a plan as next"'); expect(h).toContain('My own piece'); });
  it('CC-09d no teaching path means no chooser, and the typed field stays', () => { const h = html(); expect(h).not.toContain('Use stage'); expect(h).toContain('What the class works on next (optional)'); });
});
