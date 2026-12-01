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
    expect(labels(html('Owner', 'Today'))).toEqual(['Today', 'Schedule', 'Post', 'Students', 'Fees']);
  });
  it('hides Fees from the Coach role and never offers Profile or Listing as tabs', () => {
    expect(navTabsFor('Coach')).toEqual(['Today', 'Schedule', 'Post', 'Students']);
    const h = html('Coach', 'Today');
    expect(labels(h)).toEqual(['Today', 'Schedule', 'Post', 'Students']);
    expect(h).not.toContain('Profile');
    expect(h).not.toContain('Listing');
  });
  it('marks only the current tab aria-current', () => {
    const h = html('Owner', 'Students');
    expect((h.match(/aria-current="page"/g) ?? []).length).toBe(1);

    expect(html('Owner', 'Profile')).not.toContain('aria-current');
  });
});
