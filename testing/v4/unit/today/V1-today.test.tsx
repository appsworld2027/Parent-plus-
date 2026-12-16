// V1 Today and shell vs prototype v4 (views today, more, noconnect). Browserless: react-native-web via react-dom/server.
// Needs the component vitest config (alias react-native -> react-native-web); see report.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { describe, expect, it } from 'vitest';
import { coachV4 } from '../../../../src/ui/coachTheme';
import { CoachBottomNav, navTabsFor } from '../../../../src/ui/CoachBottomNav';
import { CoachTopBar } from '../../../../src/ui/CoachTopBar';
import { MenuList } from '../../../../src/ui/MenuList';
import { menuSectionsFor } from '../../../../src/ui/menuRows';
import { NoConnect, OfflineNote } from '../../../../src/ui/NoConnect';
import { NeedsYou } from '../../../../src/today/NeedsYou';
import { TodayTiles } from '../../../../src/today/TodayTiles';
import { todayGreeting } from '../../../../src/today/todayHeader';

// react-native-web renders registered StyleSheet styles as deterministic atomic classes and inline objects as inline CSS.
// Render the expected style both ways and require one complete form in the markup: checks the real value, not the class spelling.
type St = ViewStyle & { fontSize?: number; color?: string };
const forms = (style: St) => {
  const reg = StyleSheet.create({ s: { ...style } as ViewStyle }).s;
  const cls = (/class="([^"]*)"/.exec(renderToStaticMarkup(<View style={reg} />))?.[1] ?? '').split(' ').filter(c => c.startsWith('r-'));
  const inline = (/style="([^"]*)"/.exec(renderToStaticMarkup(<View style={{ ...style } as ViewStyle} />))?.[1] ?? '').split(';').filter(Boolean);
  return [cls, inline].filter(f => f.length > 0);
};
const has = (h: string, style: St) => forms(style).some(f => f.every(t => h.includes(t)));
const text = (h: string) => h.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
const academy = { id: 'a', name: 'Clay Juniors', timezone: 'Asia/Kolkata' } as never;
const kid = (id: string) => ({ id, name: `Kid ${id}`, age_years: 8, archived_at: null });
const enrol = (id: string, s: string) => ({ id, student_id: s, batch_id: 'b', starts_on: '2020-01-01', ends_on: null });

describe('V1-TODAY tokens', () => {
  it('V1-TODAY-01 v4 tokens: card and list radius 16, nav 20, avatar 34 with radius 11, nav label 11, nav glyph 18', () => {
    expect(coachV4.radius).toMatchObject({ card: 16, list: 16, nav: 20, avatar: 11, button: 14, pill: 99 });
    expect(coachV4.size).toMatchObject({ avatar: 34, navLabel: 11, navGlyph: 18, row: 56, tap: 44 });
    expect(coachV4.color).toMatchObject({ paper: '#0c1722', card: '#132231', line: '#24384a', soft: '#1c2f40', ink: '#f9fbfd', mut: '#9eb2c4' });
  });
});

describe('V1-TODAY bottom nav and top bar', () => {
  it('V1-TODAY-02 nav tabs, glyphs and v4 sizes; Coach has no Fees', () => {
    const h = renderToStaticMarkup(<CoachBottomNav role="Owner" current="Today" onSelect={() => {}} />);
    expect(navTabsFor('Owner')).toEqual(['Today', 'Schedule', 'Post', 'Students', 'Fees']);
    expect(navTabsFor('Coach')).toEqual(['Today', 'Schedule', 'Post', 'Students']);
    expect(text(h)).toContain('|⌂|Today|▦|Schedule|+|Post|☺|Students|₹|Fees|');
    expect(has(h, { borderRadius: 20 })).toBe(true);
    expect(has(h, { fontSize: 11 })).toBe(true);
    expect(has(h, { fontSize: 18 })).toBe(true);
    expect(has(h, { fontSize: 16 })).toBe(false);
  });
  it('V1-TODAY-03 bell badge uses the v4 rose with dark text and shows the count', () => {
    const h = renderToStaticMarkup(<CoachTopBar academy="Clay Juniors" role="Owner" count={3} onBack={() => {}} onBell={() => {}} onMenu={() => {}} />);
    expect(h).toContain('aria-label="3 items need you"');
    expect(has(h, { backgroundColor: '#FF5D8F' })).toBe(true);
    expect(has(h, { color: '#000' })).toBe(true);
  });
});

describe('V1-TODAY menu (v4 more)', () => {
  it('V1-TODAY-04 sections come in v4 order: New in v3 first, then Menu; role filters as v4', () => {
    const owner = menuSectionsFor('Owner');
    expect(owner.map(s => s.heading)).toEqual(['New in v3', 'Menu']);
    expect(owner[1].rows.map(r => r.title)).toEqual(['Reports', 'Messages and announcements', 'Updates', 'Trials', 'Batches', 'Profile and verification', 'Staff and roles', 'Support and safety', 'Settings and account', 'Activity history']); // FB16-D4: no Listing row (merged into My Class Page)
    const coach = menuSectionsFor('Coach');
    expect(coach[0].rows.map(r => r.title)).toEqual(['All coach journeys', 'My Teaching Path', 'Child cards']);
    expect(coach[1].rows.map(r => r.title)).toEqual(['Reports', 'Updates', 'Batches', 'Support and safety', 'Settings and account']);
    expect(menuSectionsFor('Admin')[1].rows.map(r => r.title)).not.toContain('Activity history');
  });
  it('V1-TODAY-05 menu rows use the v4 rounded-square avatar (34px, radius 11) and a 16px list radius', () => {
    const [, menu] = menuSectionsFor('Owner');
    const h = renderToStaticMarkup(<MenuList rows={menu.rows.slice(0, 2)} onOpen={() => {}} />);
    expect(has(h, { width: 34, height: 34, borderRadius: 11 })).toBe(true);
    expect(has(h, { borderRadius: 16 })).toBe(true);
    expect(has(h, { borderRadius: 18 })).toBe(false);
  });
});

describe('V1-TODAY needs you and tiles', () => {
  const run = (o: Partial<React.ComponentProps<typeof NeedsYou>> = {}) => renderToStaticMarkup(<NeedsYou academy={academy} students={[kid('1'), kid('2')]} enrolments={[enrol('e1', '1'), enrol('e2', '2')]} observations={[]} recipients={[]} onPress={() => {}} {...o} />);
  it('V1-TODAY-06 feedback queue row shows the count in a v4 avatar, v4 title wording and a 16px card', () => {
    const h = run();
    expect(text(h)).toContain('|2|2 children need feedback|');
    expect(has(h, { width: 34, height: 34, borderRadius: 11 })).toBe(true);
    expect(has(h, { borderRadius: 16 })).toBe(true);
    expect(has(h, { borderRadius: 18 })).toBe(false);
  });
  it('V1-TODAY-07 loading and error never read as caught up', () => {
    expect(text(run({ loading: true }))).toContain('Checking…');
    expect(run({ loading: true })).not.toContain('All caught up');
    expect(run({ error: 'Needs you list could not load. Reference: r1' })).not.toContain('All caught up');
    expect(run({ feedbackError: 'Feedback could not load. Reference: r2' })).not.toContain('All caught up');
  });
  it('V1-TODAY-08 empty queue says All caught up (wording pinned by locked acceptance tests)', () => {
    expect(text(run({ students: [], enrolments: [] }))).toContain('All caught up');
  });
  it('V1-TODAY-09 tiles keep v4 order Fees collected, Attendance, Children updated; hero says Next class', () => {
    const m = (key: 'fees' | 'att' | 'upd', title: string) => ({ key, title, value: '50%', available: true, def: 'd', src: 's', period: 'p', to: 'Fees' as const });
    const h = renderToStaticMarkup(<TodayTiles metrics={[m('fees', 'Fees collected'), m('att', 'Attendance'), m('upd', 'Children updated')]} next={{ id: 'c', batchName: 'Clay Juniors', label: 'Sat 5 Dec 17:00' }} onMetric={() => {}} onOpenClass={() => {}} />);
    const t = text(h);
    expect(t.indexOf('Fees collected')).toBeLessThan(t.indexOf('Attendance'));
    expect(t.indexOf('Attendance')).toBeLessThan(t.indexOf('Children updated'));
    expect(t).toContain('Next class · Sat 5 Dec 17:00|Clay Juniors|Open');
    expect(has(h, { backgroundColor: '#AEDFC8' })).toBe(true);
    expect(has(h, { backgroundColor: '#B2D4F0' })).toBe(true);
    expect(has(h, { backgroundColor: '#F2D58A' })).toBe(true);
    expect(has(h, { borderRadius: 16 })).toBe(true);
  });
});

describe('V1-TODAY header, offline and reconnect', () => {
  it('V1-TODAY-10 greeting follows the hour in the academy zone and includes the first name', () => {
    const at = (iso: string, name?: string) => todayGreeting('Asia/Kolkata', name, new Date(iso));
    expect(at('2026-12-05T04:00:00Z', 'Meera')).toBe('Good morning, Meera');      // 09:30 IST
    expect(at('2026-12-05T08:00:00Z', 'Meera')).toBe('Good afternoon, Meera');    // 13:30 IST
    expect(at('2026-12-05T13:00:00Z', 'Meera')).toBe('Good evening, Meera');      // 18:30 IST
    expect(at('2026-12-05T13:00:00Z')).toBe('Good evening');
    expect(at('2026-12-05T13:00:00Z', '   ')).toBe('Good evening');
  });
  it('V1-TODAY-11 reconnect screen: v4 copy, Retry and Sign out, never shows the workspace as empty or successful', () => {
    const h = renderToStaticMarkup(<NoConnect onRetry={() => {}} onSignOut={() => {}} />);
    const t = text(h);
    expect(t).toContain('Let’s reconnect.');
    expect(t).toContain('Your workspace is not shown as empty while we cannot check it.');
    expect(h).toContain('aria-label="Retry"');
    expect(h).toContain('aria-label="Sign out"');
    for (const bad of ['All caught up', 'Connected', 'Saved', 'No classes', 'No children']) expect(t).not.toContain(bad);
  });
  it('V1-TODAY-12 a failed retry keeps the reconnect screen and shows the reason; retrying disables Retry', () => {
    const failed = renderToStaticMarkup(<NoConnect error="You are offline. Nothing was changed or sent." onRetry={() => {}} onSignOut={() => {}} />);
    expect(text(failed)).toContain('You are offline. Nothing was changed or sent.');
    expect(text(failed)).toContain('Let’s reconnect.');
    const busy = renderToStaticMarkup(<NoConnect retrying onRetry={() => {}} onSignOut={() => {}} />);
    expect(busy).toContain('aria-disabled="true"');
    expect(text(busy)).toContain('Retrying…');
  });
  it('V1-TODAY-13 offline note: v4 wording when offline, nothing when online', () => {
    expect(text(renderToStaticMarkup(<OfflineNote offline />))).toContain('You are offline. Saved data may be out of date. Changes are refused or kept as drafts.');
    expect(renderToStaticMarkup(<OfflineNote offline />)).toContain('role="status"');
    expect(renderToStaticMarkup(<OfflineNote offline={false} />)).toBe('');
  });
});
