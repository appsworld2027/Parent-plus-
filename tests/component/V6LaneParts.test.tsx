// @vitest-environment happy-dom
// QA-DEF-1101: the shell knows by the route's name that V6 has a screen, before the lane that holds it is fetched. So every lane must really hold what is promised for it.
import { expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' })); vi.stubGlobal('__DEV__', false);
import { SHELL_PARTS, more, screenFor } from '../../src/v6/shell/registry';
import { ROUTES, ROUTE_NAMES } from '../../src/v6/shell/routes';

it('every lane holds a screen for each of its routes, and every screen opened under an earlier name is there', async () => {
  const held = new Map<string, unknown>(); for (const p of SHELL_PARTS) held.set(p.name, await p.load());
  const missing = ROUTE_NAMES.filter(r => { const lane = ROUTES[r].lane; if (lane === 'setup' || lane === 'today') return false; const m = held.get(`v6-${lane}`) as { lane: { screens: Record<string, unknown> } }; return !m.lane.screens[r]; });
  expect(missing).toEqual([]); expect(ROUTE_NAMES.filter(r => ROUTES[r].lane !== 'setup' && !screenFor(r))).toEqual([]);
  const extra = held.get('v6-extra') as { MORE: Record<string, unknown> }; expect(Object.keys(extra.MORE).sort()).toEqual(Object.keys(more).sort());
}, 60_000);
