// Browserless render of the Coach Plus V3 bottom navigation (react-native-web via react-dom/server).
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CoachBottomNav, navTabsFor } from '../../src/ui/CoachBottomNav';

const html = (role: 'Owner' | 'Admin' | 'Coach', current: string) => renderToStaticMarkup(<CoachBottomNav role={role} current={current} onSelect={() => {}} />);
const labels = (h: string) => [...h.matchAll(/<div[^>]*role="tab"[^>]*>/g)].map(m => /aria-label="([^"]+)"/.exec(m[0])?.[1]);

describe('Coach Plus V3 bottom navigation', () => {
  it('shows Today, Schedule, Post, Students, Fees to an owner and admin', () => {
    expect(navTabsFor('Owner')).toEqual(['Today', 'Schedule', 'Post', 'Students', 'Fees']);
    expect(navTabsFor('Admin')).toEqual(['Today', 'Schedule', 'Post', 'Students', 'Fees']);
    expect(labels(html('Owner', 'Today'))).toEqual(['Today', 'Schedule', 'Collect Feedback', 'Students', 'Fees']);
  });
  it('hides Fees from the Coach role and never offers Profile or Listing as tabs', () => {
    expect(navTabsFor('Coach')).toEqual(['Today', 'Schedule', 'Post', 'Students']);
    const h = html('Coach', 'Today');
    expect(labels(h)).toEqual(['Today', 'Schedule', 'Collect Feedback', 'Students']);
    expect(h).not.toContain('Profile');
    expect(h).not.toContain('Listing');
  });
  it('marks only the current tab aria-current', () => {
    const h = html('Owner', 'Students');
    expect((h.match(/aria-current="page"/g) ?? []).length).toBe(1);

    expect(html('Owner', 'Profile')).not.toContain('aria-current');
  });
  it('FB19 C24: the centre tab shows "Collect Feedback" with a camera-and-recorder circle; its accessible name matches', () => {
    const h = html('Owner', 'Today');
    expect(h).toContain('Collect Feedback');
    expect(labels(h)).toContain('Collect Feedback');
    expect(h).toContain('data-testid="nav-camera-recorder"'); // the joined circle icon (two halves)
    expect(h).not.toContain('>+<');
    // only the centre tab changes its visible words
    for (const t of ['Today', 'Schedule', 'Students', 'Fees']) expect(h).toContain(`>${t}<`);
  });
  it('FB19 C24: at 200% zoom the tabs are icons only and the tab keeps its accessible name', () => {
    const h = renderToStaticMarkup(<CoachBottomNav role="Owner" current="Today" onSelect={() => {}} width={280} />);
    expect(h).not.toContain('>Collect Feedback<'); expect(labels(h)).toContain('Collect Feedback');
  });
});
