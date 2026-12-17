// Lane L10 (W3.7), requirement 16.10: owner manages identity assets; a staff coach sees the teaching studio only.
import { describe, expect, it } from 'vitest';
import { sharingEntitlements } from '../../src/sharing';

describe('16.10 feature entitlements', () => {
  it('16.10 owner (independent coach or academy owner) manages identity assets', () => {
    expect(sharingEntitlements('owner')).toEqual({ identityAssets: true, teachingStudio: true });
  });
  it('16.10 admin keeps the V4 page-publish right, so it manages identity assets too (D-V4P-L10-01)', () => {
    expect(sharingEntitlements('admin').identityAssets).toBe(true);
  });
  it('16.10 a staff coach or assistant sees the teaching studio only', () => {
    expect(sharingEntitlements('coach')).toEqual({ identityAssets: false, teachingStudio: true });
    expect(sharingEntitlements('assistant')).toEqual({ identityAssets: false, teachingStudio: true });
  });
  it('16.10 unknown or missing role fails closed', () => {
    expect(sharingEntitlements(null)).toEqual({ identityAssets: false, teachingStudio: false });
    expect(sharingEntitlements('superuser' as never)).toEqual({ identityAssets: false, teachingStudio: false });
  });
});
