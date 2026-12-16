// Coach Plus V3 Menu rows (prototype V.more: "Menu" list and "New in v3" list) and where each one goes.
// Data only, so the order, the role filter and "no dead tap" can be tested without a browser.
export type MenuRole = 'Owner' | 'Admin' | 'Coach';
export type MenuKey = 'reports' | 'messages' | 'updates' | 'trials' | 'batches' | 'profile' | 'listing' | 'staff' | 'support' | 'settings' | 'activity' | 'families' | 'workshops'
  | 'journeys' | 'paths' | 'cards' | 'classpage' | 'waitlist' | 'myweek' | 'feetypes' | 'quick';
export type MenuRow = { key: MenuKey; title: string; subtitle: string };
// Pages shown inside the menu screen (back returns to the menu root).
export type MenuView = 'root' | 'reports' | 'messages' | 'trials' | 'staff' | 'support' | 'settings' | 'myweek' | 'cards' | 'paths' | 'updates' | 'quick' | 'notBuilt';
export type MenuScreen = 'Today' | 'Post' | 'Students' | 'Fees' | 'Profile' | 'Listing' | 'Families' | 'Workshops' | 'Camps';
export type MenuTarget = { type: 'screen'; screen: MenuScreen } | { type: 'view'; view: Exclude<MenuView, 'root' | 'notBuilt'> } | { type: 'notBuilt' };

export const MENU_ROWS: MenuRow[] = [
  { key: 'reports', title: 'Reports', subtitle: 'Attendance, enrolment, fees, updates' },
  { key: 'messages', title: 'Messages and announcements', subtitle: 'Parents' },
  { key: 'updates', title: 'Updates', subtitle: 'Drafts, published, failed' },
  { key: 'trials', title: 'Trials', subtitle: 'Requests and conversion' },
  { key: 'batches', title: 'Batches', subtitle: 'Create, edit, archive' },
  { key: 'profile', title: 'Profile and verification', subtitle: 'Provider details' },
  { key: 'listing', title: 'Listing', subtitle: 'Preview and publish' },
  { key: 'staff', title: 'Staff and roles', subtitle: 'Invite, assign, remove' },
  { key: 'support', title: 'Support and safety', subtitle: 'Cases and moderation' },
  { key: 'settings', title: 'Settings and account', subtitle: 'Preferences, password, data' },
  { key: 'activity', title: 'Activity history', subtitle: 'Who changed what' },
];
// v4 "Families connected" entry. Shown for every role above the two pinned sections, so those lists stay exactly as the locked tests expect.
export const FAMILIES_ROW: MenuRow = { key: 'families', title: 'Families', subtitle: 'Who is connected, invites, held updates' };
export const WORKSHOPS_ROW: MenuRow = { key: 'workshops', title: 'Workshops', subtitle: 'One-off sessions, kits and who is in' };
export const NEW_IN_V3: MenuRow[] = [
  { key: 'journeys', title: 'All coach journeys', subtitle: 'Every phase, step by step' },
  { key: 'paths', title: 'My Teaching Path', subtitle: 'Your method in your words' },
  { key: 'cards', title: 'Child cards', subtitle: 'Monthly, from your notes' },
  { key: 'classpage', title: 'My Class Page', subtitle: 'Share on WhatsApp' },
  { key: 'waitlist', title: 'Waitlist and seats', subtitle: 'Fill seats fairly' },
  { key: 'myweek', title: 'My Week', subtitle: 'All your teaching places' },
  { key: 'feetypes', title: 'Packs, terms, camps', subtitle: 'Records only' },
  { key: 'quick', title: 'Quick start', subtitle: 'One class, a few names' },
];

// V3 filters: Profile, Listing, Activity are Owner only; Coach has no Messages or Trials. Staff (P70, D-04): Owner manages; Admin may open it read-only
// ("Only the owner manages staff."). The pinned Owner and Coach lists are unchanged.
export function menuRowsFor(role: MenuRole): MenuRow[] {
  // G6 P82 N3: an Admin's Staff row says what the page shows (read-only), not actions the Admin cannot take.
  const adminStaff = (r: MenuRow): MenuRow => role === 'Admin' && r.key === 'staff' ? { ...r, subtitle: 'Only the owner manages staff' } : r;
  return MENU_ROWS.map(adminStaff).filter(r => {
    // Founder 16 Dec 2026 (FB16-B3): the separate listing is merged into My Class Page (New in v3), so no Listing row.
    if (r.key === 'listing') return false;
    if (role !== 'Owner' && ['profile', 'listing', 'activity'].includes(r.key)) return false;
    if (role === 'Coach' && r.key === 'staff') return false;
    if (role === 'Coach' && ['messages', 'trials'].includes(r.key)) return false;
    return true;
  });
}
export function newInV3For(role: MenuRole): MenuRow[] {
  return role === 'Coach' ? NEW_IN_V3.filter(r => ['journeys', 'paths', 'cards'].includes(r.key)) : NEW_IN_V3;
}

// Rows with no screen yet. They are shown with a "Not built yet" tag and open an honest page, never a dead tap.
export const NOT_BUILT_KEYS: MenuKey[] = ['activity', 'journeys', 'waitlist'];

const TARGETS: Partial<Record<MenuKey, MenuTarget>> = {
  reports: { type: 'view', view: 'reports' },
  messages: { type: 'view', view: 'messages' },
  updates: { type: 'view', view: 'updates' }, // v4 V.updates: list of updates with state, then "Write update" (QA-DEF-2208)
  trials: { type: 'view', view: 'trials' },
  batches: { type: 'screen', screen: 'Students' },
  families: { type: 'screen', screen: 'Families' },
  workshops: { type: 'screen', screen: 'Workshops' },
  profile: { type: 'screen', screen: 'Profile' },
  listing: { type: 'screen', screen: 'Listing' },
  staff: { type: 'view', view: 'staff' },
  support: { type: 'view', view: 'support' },
  settings: { type: 'view', view: 'settings' },
  paths: { type: 'view', view: 'paths' }, // v4 V.paths: one row per batch, opens that batch's teaching path (QA-DEF-902)
  cards: { type: 'view', view: 'cards' }, // v4 V.cards "<Month> child cards" list (P98); the card also stays inside the student profile
  classpage: { type: 'screen', screen: 'Listing' },
  myweek: { type: 'view', view: 'myweek' },
  feetypes: { type: 'screen', screen: 'Camps' }, // v4 V.feetypes: records-only page with camps (P95)
  quick: { type: 'view', view: 'quick' }, // v4 V.quick "Start with one class" (QA-DEF-2506)
};
export function menuTarget(key: MenuKey): MenuTarget { return TARGETS[key] ?? { type: 'notBuilt' }; }

// Back from a menu page goes to the menu root; back from the root goes to Today.
export function nextMenuView(view: MenuView): MenuView | 'today' { return view === 'root' ? 'today' : 'root'; }

// v4 "more" view order: the "New in v3" list first, then "Menu" (prototype V.more wraps the original Menu).
export type MenuSection = { heading: 'New in v3' | 'Menu'; rows: MenuRow[] };
export function menuSectionsFor(role: MenuRole): MenuSection[] {
  return [{ heading: 'New in v3', rows: newInV3For(role) }, { heading: 'Menu', rows: menuRowsFor(role) }];
}
