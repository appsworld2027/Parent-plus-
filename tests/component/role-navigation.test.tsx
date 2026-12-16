// V1 role source (P28 audit item 5): the shell takes its role from the signed-in membership, not a constant, and fails closed.
import { describe, expect, it } from 'vitest';
import { appRole, canOpenTab, canOpenMenuKey } from '../../src/auth/role';
import { menuRowsFor, menuSectionsFor } from '../../src/ui/menuRows';
import { navTabsFor } from '../../src/ui/CoachBottomNav';

describe('appRole', () => {
  it('maps membership roles to shell roles', () => {
    expect(appRole({ role: 'owner' })).toBe('Owner'); expect(appRole({ role: 'admin' })).toBe('Admin'); expect(appRole({ role: 'coach' })).toBe('Coach');
  });
  it('fails closed to the least-privileged role when the role is missing or unknown', () => {
    for (const r of [undefined, null, '', 'OWNER ', 'root', 42, 'assistant']) expect(appRole({ role: r as never })).toBe('Coach');
    expect(appRole({})).toBe('Coach'); // a loaded workspace without a role
    expect(appRole(null)).toBe('Owner'); // no workspace yet: empty shells only
  });
});
describe('navigation per role (permission tests)', () => {
  it('Owner sees every tab and every menu row; Admin loses owner-only rows; Coach loses fees and parent-facing rows', () => {
    expect(navTabsFor('Owner')).toContain('Fees'); expect(navTabsFor('Admin')).toContain('Fees'); expect(navTabsFor('Coach')).not.toContain('Fees');
    const keys = (r: Parameters<typeof menuRowsFor>[0]) => menuRowsFor(r).map(x => x.key);
    for (const k of ['profile', 'activity']) { expect(keys('Owner')).toContain(k); expect(keys('Admin')).not.toContain(k); expect(keys('Coach')).not.toContain(k); }
    // FB16-B3: no Listing row for anyone; the Listing screen now hosts My Class Page, so opening it follows the My Class Page permission.
    for (const r of ['Owner', 'Admin', 'Coach'] as const) { expect(keys(r)).not.toContain('listing'); expect(canOpenMenuKey(r, 'listing')).toBe(canOpenMenuKey(r, 'classpage')); }
    expect(canOpenMenuKey('Owner', 'listing')).toBe(true); expect(canOpenMenuKey('Coach', 'listing')).toBe(false);
    // D-04 (founder; P69 #253): an Admin may open Staff and roles read-only ("Only the owner manages staff."); Coaches never see it.
    expect(keys('Owner')).toContain('staff'); expect(keys('Admin')).toContain('staff'); expect(keys('Coach')).not.toContain('staff');
    for (const k of ['messages', 'trials']) { expect(keys('Admin')).toContain(k); expect(keys('Coach')).not.toContain(k); }
  });
  it('a route a role cannot see is refused even if asked for directly', () => {
    expect(canOpenTab('Coach', 'Fees')).toBe(false); expect(canOpenTab('Coach', 'Today')).toBe(true); expect(canOpenTab('Admin', 'Fees')).toBe(true);
    expect(canOpenMenuKey('Coach', 'staff')).toBe(false); expect(canOpenMenuKey('Admin', 'staff')).toBe(true); expect(canOpenMenuKey('Owner', 'staff')).toBe(true);
    expect(canOpenMenuKey('Coach', 'messages')).toBe(false);
  });
  it('the menu sections for each role list only rows that role may open', () => {
    for (const role of ['Owner', 'Admin', 'Coach'] as const)
      for (const sec of menuSectionsFor(role)) for (const row of sec.rows) expect(canOpenMenuKey(role, row.key), `${role}:${row.key}`).toBe(true);
  });
});
