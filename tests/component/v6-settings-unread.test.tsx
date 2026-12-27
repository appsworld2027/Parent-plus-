// @vitest-environment happy-dom
// Settings rows that could not be read (QA-DEF-13853), and the avatar of a subject V6 does not draw (QA-DEF-14221).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const now = vi.hoisted(() => ({ role: 'owner', read: { value: null as unknown, failed: false, stale: false, reload: () => { now.asked++; } }, asked: 0 }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: { id: 'a1', name: 'Test academy', role: now.role, timezone: 'Asia/Kolkata' }, session: { user: { id: 'u1' } } }) }));
vi.mock('../../src/auth/role', () => ({ appRole: () => (now.role === 'owner' ? 'Owner' : now.role === 'admin' ? 'Admin' : 'Coach') }));
vi.mock('../../src/v6/shell/context', () => ({ useShell: () => ({ go: vi.fn(), tab: vi.fn(), toast: vi.fn() }) }));
vi.mock('../../src/v6/shell/Frame', () => ({ Page: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock('../../src/v6/growth/notifRead', () => ({ useRead: () => now.read }));
import { LookPreview } from '../../src/ui/v6/look';
import { CoachAvatar } from '../../src/ui/v6/pictures';
import { CoachTypeRow } from '../../src/v6/growth/CoachType';
import { Found } from '../../src/v6/growth/Found';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); Object.assign(now, { role: 'owner', asked: 0 }); now.read = { ...now.read, value: null, failed: false }; });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const show = async (what: React.ReactNode) => { await act(async () => { root.render(what); }); return host.textContent ?? ''; };

it.each([['Coach type', CoachTypeRow], ['Let coaches find my academy', Found]] as const)('%s: a value that could not be read is said, and a tap asks again; while it is on its way nothing is said', async (name, Row) => {
  expect(await show(<Row />)).not.toContain('Could not be read'); now.read = { ...now.read, failed: true }; const words = await show(<Row key="2" />); expect(words).toContain(name); expect(words).toContain('Could not be read');
  await act(async () => { (host.querySelector('[role="button"],button') as HTMLElement).click(); }); expect(now.asked).toBe(1);
});
it('an avatar wears no other subject’s things', async () => {
  const drawn = async (subject: string, home: string) => { await show(<LookPreview key={subject} coach={{ subject, home, gender: 'F' } as never}><CoachAvatar id="f1" size={48} /></LookPreview>); return host.innerHTML; };
  // Since 27 Dec 2026 an avatar is a painted face of its own: the same one whatever the coach teaches, so no beret or headphones of a neighbouring subject can stand on it.
  const face = (html: string) => /<image href="([^"]+)"/.exec(html)?.[1], first = face(await drawn('drawing', 'drawing')); expect(first).toMatch(/\/library\/avatar-f1/);
  for (const [subject, home] of [['phonetics', 'phonetics'], ['handwriting', 'drawing'], ['chess', 'phonetics'], ['maths', 'phonetics'], ['hindi', 'phonetics'], ['storytelling', 'phonetics']]) { const html = await drawn(subject, home); expect(face(html), subject).toBe(first); expect(html, subject).not.toMatch(/<ellipse|<path/i); }
});
