// @vitest-environment happy-dom
// Growth without a class (QA-DEF-13855), Settings rows that could not be read (QA-DEF-13853), and the avatar of a subject V6 does not draw (QA-DEF-14221).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const now = vi.hoisted(() => ({ role: 'owner', week: null as unknown, read: { value: null as unknown, failed: false, stale: false, reload: () => { now.asked++; } }, asked: 0 }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: { id: 'a1', name: 'Test academy', role: now.role, timezone: 'Asia/Kolkata' }, session: { user: { id: 'u1' } } }) }));
vi.mock('../../src/auth/role', () => ({ appRole: () => (now.role === 'owner' ? 'Owner' : now.role === 'admin' ? 'Admin' : 'Coach') }));
vi.mock('../../src/v6/shell/context', () => ({ useShell: () => ({ go: vi.fn(), tab: vi.fn(), toast: vi.fn() }) }));
vi.mock('../../src/v6/shell/Frame', () => ({ Page: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock('../../src/v6/growth/schedule', () => ({ useWeek: () => ({ week: now.week, failed: false, reload: () => undefined }) }));
vi.mock('../../src/v6/growth/notifRead', () => ({ useRead: () => now.read }));
vi.mock('../../src/v6/classes/lesson', () => ({ useIdeaHistory: () => [] }));
import { LookPreview } from '../../src/ui/v6/look';
import { CoachAvatar } from '../../src/ui/v6/pictures';
import { Growth } from '../../src/v6/growth/Growth';
import { CoachTypeRow } from '../../src/v6/growth/CoachType';
import { Found } from '../../src/v6/growth/Found';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); Object.assign(now, { role: 'owner', week: null, asked: 0 }); now.read = { ...now.read, value: null, failed: false }; });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const show = async (what: React.ReactNode) => { await act(async () => { root.render(what); }); return host.textContent ?? ''; };
const week = (more: object) => ({ sessions: 0, single: 0, perMonth: 0, hoursYear: 0, batches: 0, weekdays: [], ...more });

it('without a class Growth says so, in place of three zeros', async () => {
  now.week = week({}); const words = await show(<Growth />); expect(words).toContain('Nothing to show yet'); expect(words).toContain('Add your schedule'); expect(words).not.toMatch(/Hours \/ year|0/);
});
it('staff read who adds the classes, and a coach with single dates only reads that', async () => {
  now.week = week({}); now.role = 'admin'; expect(await show(<Growth />)).toContain('When the owner adds classes'); now.role = 'owner'; now.week = week({ single: 2 }); expect(await show(<Growth key="2" />)).toContain('No weekly rhythm yet');
});
it('with classes the numbers stand', async () => { now.week = week({ sessions: 2, perMonth: 8, hoursYear: 104, batches: 1 }); expect(await show(<Growth />)).toMatch(/8.*Hours \/ year/); });
it.each([['Coach type', CoachTypeRow], ['Let coaches find my academy', Found]] as const)('%s: a value that could not be read is said, and a tap asks again; while it is on its way nothing is said', async (name, Row) => {
  expect(await show(<Row />)).not.toContain('Could not be read'); now.read = { ...now.read, failed: true }; const words = await show(<Row key="2" />); expect(words).toContain(name); expect(words).toContain('Could not be read');
  await act(async () => { (host.querySelector('[role="button"],button') as HTMLElement).click(); }); expect(now.asked).toBe(1);
});
it('an avatar wears no other subject’s things', async () => {
  const drawn = async (subject: string, home: string) => { await show(<LookPreview key={subject} coach={{ subject, home, gender: 'F' } as never}><CoachAvatar id="f1" size={48} /></LookPreview>); return host.innerHTML; };
  const HEADPHONES = 'M19 30Q19 12 32 12Q45 12 45 30', BERET = /<ellipse/i;
  expect(await drawn('drawing', 'drawing')).toMatch(BERET); expect(await drawn('phonetics', 'phonetics')).toContain(HEADPHONES);
  for (const [subject, home] of [['handwriting', 'drawing'], ['chess', 'phonetics'], ['maths', 'phonetics'], ['hindi', 'phonetics'], ['storytelling', 'phonetics']]) { const html = await drawn(subject, home); expect(html, subject).not.toMatch(BERET); expect(html, subject).not.toContain(HEADPHONES); expect(html, subject).toMatch(/<svg/i); }
});
