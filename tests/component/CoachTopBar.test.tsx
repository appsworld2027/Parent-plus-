import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CoachTopBar } from '../../src/ui/CoachTopBar';

const html = (p: Partial<React.ComponentProps<typeof CoachTopBar>> = {}) => renderToStaticMarkup(<CoachTopBar academy="The Creative Room" role="Owner" count={2} onBack={() => {}} onBell={() => {}} onMenu={() => {}} {...p} />);
describe('Coach Plus V3 top bar', () => {
  it('shows Coach Plus, academy and role, bell count and menu', () => {
    const h = html();
    expect(h).toContain('Coach Plus');
    expect(h).toContain('>The Creative Room<');
    expect(h).toContain('> · Owner<');
    expect(h).toContain('aria-label="2 items need you"');
    expect(h).toContain('aria-label="Open support and diagnostics"');
  });
  it('shows the back arrow only when there is somewhere to go back to', () => {
    expect(html({ showBack: true })).toContain('aria-label="Go back"');
    expect(html({ showBack: false })).not.toContain('aria-label="Go back"');
  });
  it('never shows a count or says nothing needs you while loading or after a failed load', () => {
    for (const state of ['loading', 'error'] as const) {
      const h = html({ count: state });
      expect(h).not.toContain('data-testid="bell-count"');
      expect(h).not.toContain('Nothing needs you');
    }
    expect(html({ count: 'error' })).toContain('aria-label="Needs you could not be loaded"');
    expect(html({ count: 'loading' })).toContain('aria-label="Checking what needs you"');
  });
  it('omits the count badge at zero and labels the bell accordingly', () => {
    const h = html({ count: 0 });
    expect(h).toContain('aria-label="Nothing needs you"');
    expect(h).not.toContain('data-testid="bell-count"');
  });
  // QA-DEF-2209: at 200% zoom (195 CSS px) the header showed "C…" / "Fic…". The name, academy and role must wrap, never clip.
  it('QA-DEF-2209: Coach Plus, academy and role wrap instead of being clipped with an ellipsis', () => {
    const h = html({ academy: 'Fictional Creative Room Academy of Clay and Paint' });
    const textClass = (t: string) => (h.match(new RegExp(`<div[^>]*class="([^"]*)"[^>]*>${t}</div>`)) ?? [])[1];
    for (const t of ['Coach Plus', 'Fictional Creative Room Academy of Clay and Paint']) {
      const cls = textClass(t);
      expect(cls, t).toBeTruthy();
      expect(cls, t).not.toMatch(/textOverflow|whiteSpace|lineClamp/);
    }
    expect(h).toMatch(/class="[^"]*r-flexWrap-[^"]*"><div[^>]*>Fictional Creative Room/);
  });
  // QA-DEF-2901: the app font has no ‹ › glyphs (they rendered as "(" ")"); the back button draws the prototype icon.
  it('QA-DEF-2901: the back button draws an icon, not the ‹ text glyph', () => {
    const h = html({ showBack: true });
    const back = h.slice(h.indexOf('aria-label="Go back"'), h.indexOf('</button>', h.indexOf('aria-label="Go back"')));
    expect(back).not.toContain('‹');
    expect(back).toMatch(/<svg|aria-hidden/);
  });
  // QA-DEF-2902: v4 top bar has the compass "All coach journeys" button between the bell and the menu, when the app wires it.
  it('QA-DEF-2902: shows the All coach journeys button between the bell and the menu when a handler is given', () => {
    const h = html({ onJourneys: () => {} });
    const bell = h.indexOf('aria-label="2 items need you"'), journeys = h.indexOf('aria-label="All coach journeys"'), menu = h.indexOf('aria-label="Open support and diagnostics"');
    expect(journeys).toBeGreaterThan(bell); expect(menu).toBeGreaterThan(journeys);
    expect(html()).not.toContain('aria-label="All coach journeys"');
  });
});
