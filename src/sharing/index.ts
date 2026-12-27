// Module 23 Sharing Engine: public, React-free interface. The studio screen is in ./ui.ts.
export type { Entitlements, ShareFormat, ShareKind, ShareLang, ShareResult, ShareRole, ShareSnapshot } from './types';
export { SHARE_FORMATS } from './types';
export { FORMAT_LABELS, shareGuard, shareText } from './messages';
export { facebookPageLink, shareAllowed } from './channels';
export { copyLink, runShare, type ShareCaps, type ShareOutcome } from './actions';
export { sharingEntitlements } from './entitlements';
export { sharingTeaser, type SharingTeaser } from './teaser';
export { assetFor, type ShareAsset } from './assets';
export { shareSnapshotFrom } from './snapshot';
