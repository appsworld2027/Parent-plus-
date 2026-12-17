import { describe, expect, it } from 'vitest';
import { WORKSHOPS_ROW, FAMILIES_ROW, MENU_ROWS, NEW_IN_V3, menuRowsFor, newInV3For, menuTarget, NOT_BUILT_KEYS, nextMenuView } from '../src/ui/menuRows';

// Coach Plus V3 Menu (prototype V.more, "Menu" and "New in v3").
describe('Coach Plus V3 menu rows', () => {
  it('lists the Owner rows in V3 order', () => {
    expect(menuRowsFor('Owner').map(r => r.title)).toEqual(['Reports', 'Messages and announcements', 'Updates', 'Trials', 'Batches', 'Profile', 'Staff and roles', 'Support and safety', 'Settings and account', 'Activity history']);
  });
  it('FB16-B3: the separate Listing row is gone while the listing is merged into My Class Page (still under New in v3)', () => {
    for (const role of ['Owner', 'Admin', 'Coach'] as const) expect(menuRowsFor(role).map(r => r.key)).not.toContain('listing');
    expect(newInV3For('Owner').map(r => r.key)).toContain('classpage');
  });
  it('gives each row a subtitle from V3', () => {
    const sub = Object.fromEntries(MENU_ROWS.map(r => [r.title, r.subtitle]));
    expect(sub['Reports']).toBe('Attendance, enrolment, fees, updates');
    expect(sub['Support and safety']).toBe('Cases and moderation');
    expect(sub['Activity history']).toBe('Who changed what');
  });
  it('hides Profile, Listing, Staff and Activity from non-Owners, and Messages and Trials from Coach (V3 filter)', () => {
    expect(menuRowsFor('Admin').map(r => r.title)).not.toContain('Activity history');
    expect(menuRowsFor('Admin').map(r => r.title)).not.toContain('Listing');
    expect(menuRowsFor('Admin').map(r => r.title)).toContain('Staff and roles'); // P70: an Admin may open it read-only (D-04, only the owner manages staff)
    // G6 P82 N3: the Admin row never promises actions the Admin cannot take; Owner keeps the pinned subtitle.
    expect(menuRowsFor('Admin').find(r => r.key === 'staff')?.subtitle).toBe('Only the owner manages staff');
    expect(menuRowsFor('Owner').find(r => r.key === 'staff')?.subtitle).toBe('Invite, assign, remove');
    expect(menuRowsFor('Coach').map(r => r.title)).toEqual(['Reports', 'Updates', 'Batches', 'Support and safety', 'Settings and account']);
  });
  it('lists New in v3 in V3 order, and the Coach sees only three', () => {
    expect(newInV3For('Owner').map(r => r.title)).toEqual(['All coach journeys', 'My Teaching Path', 'Child cards', 'My Class Page', 'Waitlist and seats', 'My Week', 'Packs, terms, camps', 'Quick start']);
    expect(newInV3For('Coach').map(r => r.title)).toEqual(['All coach journeys', 'My Teaching Path', 'Child cards']);
  });
  it('every row resolves to a screen, a menu page, or an honest Not built yet (never a dead tap)', () => {
    for (const r of [...MENU_ROWS, ...NEW_IN_V3]) expect(['screen', 'view', 'notBuilt'], r.key).toContain(menuTarget(r.key).type);
    expect(menuTarget('profile')).toEqual({ type: 'screen', screen: 'Profile' });
    expect(menuTarget('listing')).toEqual({ type: 'screen', screen: 'Listing' });
    expect(menuTarget('support')).toEqual({ type: 'view', view: 'support' });
    expect(menuTarget('settings')).toEqual({ type: 'view', view: 'settings' });
    expect(menuTarget('nope' as never).type).toBe('notBuilt');
  });
  it('lists exactly the rows that are not built yet', () => {
    expect([...NOT_BUILT_KEYS].sort()).toEqual(['activity', 'journeys', 'waitlist']);
    for (const r of [...MENU_ROWS, ...NEW_IN_V3]) expect(menuTarget(r.key).type === 'notBuilt', r.key).toBe(NOT_BUILT_KEYS.includes(r.key));
  });
  it('going back from a menu page returns to the menu root, from the root to Today', () => {
    expect(nextMenuView('support')).toBe('root');
    expect(nextMenuView('root')).toBe('today');
  });
});

// P56 mount (L1): Families sits above the sections for every role and opens the Families screen; the pinned lists above are unchanged.
describe('Families menu entry', () => {
  it('has its own row that opens the Families screen and is not an unbuilt tag', () => {
    expect(FAMILIES_ROW.title).toBe('Families');
    expect(menuTarget('families')).toEqual({ type: 'screen', screen: 'Families' });
    expect(NOT_BUILT_KEYS).not.toContain('families');
    expect([...MENU_ROWS].map(r => r.key)).not.toContain('families');
  });
});

// P54 mount (L1): Workshops has its own row above the pinned sections and opens the Workshops screen.
describe('Workshops menu entry', () => {
  it('has its own row, opens the Workshops screen, and is not in the pinned lists', () => {
    expect(WORKSHOPS_ROW.title).toBe('Workshops');
    expect(menuTarget('workshops')).toEqual({ type: 'screen', screen: 'Workshops' });
    expect(NOT_BUILT_KEYS).not.toContain('workshops');
    expect([...MENU_ROWS, ...NEW_IN_V3].map(r => r.key)).not.toContain('workshops');
  });
});

// P95 (V7 S-42): "Packs, terms, camps" opens the v4 records page (camps), no longer the monthly Fees screen.
describe('Packs, terms, camps menu entry', () => {
  it('opens the Camps screen', () => { expect(menuTarget('feetypes')).toEqual({ type: 'screen', screen: 'Camps' }); });
});

describe('Child cards row opens the v4 month list (G7 screens, P98)', () => {
  it('"Child cards" opens the menu page "cards", not the Students screen', async () => {
    const { menuTarget } = await import('../src/ui/menuRows');
    expect(menuTarget('cards')).toEqual({ type: 'view', view: 'cards' });
  });
});

// QA-DEF-902 / QA-DEF-2208 / QA-DEF-2506 (P104): My Teaching Path, Updates and Quick start open their own v4 views (V.paths, V.updates, V.quick), never a general tab.
describe('v4 menu views for paths, updates and quick start', () => {
  it('My Teaching Path opens the menu page "paths", not Students', () => { expect(menuTarget('paths')).toEqual({ type: 'view', view: 'paths' }); });
  it('Updates opens the menu page "updates", not the Post form', () => { expect(menuTarget('updates')).toEqual({ type: 'view', view: 'updates' }); });
  it('Quick start opens the menu page "quick", not Today', () => { expect(menuTarget('quick')).toEqual({ type: 'view', view: 'quick' }); });
  it('no New in v3 row lands on a bottom-nav tab', () => {
    for (const r of NEW_IN_V3) { const t = menuTarget(r.key); if (t.type === 'screen') expect(['Today', 'Schedule', 'Post', 'Students', 'Fees'], r.key).not.toContain(t.screen); }
  });
});

describe('FB16: Sign out is not a menu row (it is its own control under the list)', () => {
  it('no role lists a Sign out row, so row counts and role-navigation stay unchanged', () => {
    for (const role of ['Owner', 'Admin', 'Coach'] as const) expect([...menuRowsFor(role), ...newInV3For(role)].map(r => r.title.toLowerCase())).not.toContain('sign out');
  });
});
