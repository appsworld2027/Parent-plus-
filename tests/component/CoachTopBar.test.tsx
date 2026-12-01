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
  it('omits the count badge at zero and labels the bell accordingly', () => {
    const h = html({ count: 0 });
    expect(h).toContain('aria-label="Nothing needs you"');
    expect(h).not.toContain('data-testid="bell-count"');
  });
});
