// Contract test for module 23 Sharing Engine: imports only src/sharing/index.ts (MODULE-CONTRACTS section 1).
import { describe, expect, it } from 'vitest';
import * as sharing from '../../src/sharing';

describe('Sharing Engine contract', () => {
  it('9.11 the format list is the spec list, in order: page link, card, DP, group icon, brochure, QR, status', () => {
    expect(sharing.SHARE_FORMATS).toEqual(['page', 'card', 'dp', 'group', 'brochure', 'qr', 'status']);
    for (const f of sharing.SHARE_FORMATS) expect(sharing.FORMAT_LABELS[f].length).toBeGreaterThan(0);
  });
  it('3.08 identity teaser "Made for you to share" opens the sharing studio only for entitled coaches', () => {
    expect(sharing.sharingTeaser({ identityAssets: true, teachingStudio: true }, true)).toEqual({ title: 'Made for you to share', description: 'Cards, QR, brochure and WhatsApp images', action: 'open:sharing' });
    expect(sharing.sharingTeaser({ identityAssets: true, teachingStudio: true }, false)?.description).toBe('Publish your page to unlock sharing');
    expect(sharing.sharingTeaser({ identityAssets: false, teachingStudio: true }, true)).toBeNull();
  });
  it('the public surface is pure: index exports no React component', () => {
    expect(Object.keys(sharing).sort()).toEqual(['FORMAT_LABELS', 'SHARE_FORMATS', 'assetFor', 'copyLink', 'facebookPageLink', 'runShare', 'shareAllowed', 'shareGuard', 'shareSnapshotFrom', 'shareText', 'sharingEntitlements', 'sharingTeaser']);
  });
  it('9.11 assets come through the L9 adapter; until L9 merges a format with no asset says so', () => {
    expect(sharing.assetFor('page')).toEqual({ kind: 'link' });
    expect(sharing.assetFor('card')).toEqual({ kind: 'image', note: 'The picture is in the images above: download it, then share it with this message.' });
  });
});
