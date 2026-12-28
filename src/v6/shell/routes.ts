// The V6 screens under the prototype's own route names (docs/product/coach-v6/prototype, `SC.*`, `NOTAB`, `TAB`, `NAV`). Pure.
// lane: whose folder builds it. bottomBar and tab: V6-R-01. top: "bar" logo, date, bell and three bars (V6-R-02); "title" Back and a title; "none" the screen draws its own.
// earlier: the screen shown until the V6 one ships.
export type EarlierScreen = 'Today' | 'Schedule' | 'Post' | 'Students' | 'Fees' | 'Profile' | 'Listing' | 'Families' | 'Workshops' | 'Camps' | 'Support' | 'NeedsFeedback' | 'Speak';
export const LANES = ['look', 'week', 'invited', 'today', 'classes', 'students', 'identity', 'growth', 'parent', 'record', 'review', 'picture'] as const;
export type Lane = typeof LANES[number];
export const TABS = ['today', 'classes', 'students', 'feedback'] as const;
export type Tab = typeof TABS[number];
export type Top = 'bar' | 'title' | 'none';
/** "setup": before the workspace opens (src/onboarding, src/auth); listed so the names stay complete, never drawn by the shell. */
export type Route = { lane: Lane | 'setup'; top: Top; bottomBar: boolean; tab: Tab | null; earlier: EarlierScreen };

const r = (lane: Route['lane'], top: Top, tab: Tab | null, earlier: EarlierScreen, bottomBar = true): Route => ({ lane, top, tab, earlier, bottomBar });
const full = (lane: Route['lane'], top: Top, earlier: EarlierScreen = 'Today') => r(lane, top, null, earlier, false);

export const ROUTES = {
  welcome: full('setup', 'none'), auth: full('setup', 'none'), b_profile: full('setup', 'title'), b_academy: full('setup', 'title'),
  b_schedule: full('week', 'title', 'Schedule'), b_review: full('week', 'title', 'Schedule'), build: full('week', 'title'), profprev: full('week', 'title', 'Listing'),
  personalise: full('look', 'title', 'Support'), library: r('look', 'title', null, 'Support'),
  a_invite: full('invited', 'title'), a_verify: full('invited', 'title'), a_role: full('invited', 'title'), a_profile: full('invited', 'title'), a_assigned: full('invited', 'title', 'Schedule'),
  today: r('today', 'bar', 'today', 'Today'),
  classes: r('classes', 'bar', 'classes', 'Schedule'), class: r('classes', 'title', 'classes', 'Schedule'), cancel: r('classes', 'title', 'classes', 'Schedule'), attendance: r('classes', 'title', 'classes', 'Schedule'),
  plan: r('classes', 'title', 'today', 'Schedule'), prep: r('classes', 'title', 'today', 'Schedule'), try: r('classes', 'title', 'today', 'Today'), ideas: r('classes', 'title', 'today', 'Today'), roadmap: r('classes', 'title', 'today', 'Today'),
  students: r('students', 'bar', 'students', 'Students'), addstudents: r('students', 'title', 'students', 'Students'), student: r('students', 'title', 'students', 'Students'),
  feedback: r('students', 'bar', 'feedback', 'Post'), review: r('students', 'title', 'feedback', 'Post'), sent: full('students', 'none', 'Post'), par_update: r('students', 'title', 'feedback', 'Post'),
  growth: r('growth', 'title', null, 'Support'), glance: r('growth', 'title', null, 'Support'), observe: r('growth', 'title', null, 'Support'), sim: r('growth', 'title', null, 'Support'), opps: r('growth', 'title', null, 'Support'),
  fees: r('growth', 'title', null, 'Fees'), academy: r('growth', 'title', null, 'Support'), settings: r('growth', 'title', null, 'Support'), notif: r('growth', 'title', null, 'Today'), menu: r('growth', 'title', null, 'Support'),
  page: r('identity', 'title', null, 'Listing'), kit: r('identity', 'title', null, 'Listing'), card: r('identity', 'title', null, 'Listing'), qr: r('identity', 'title', null, 'Listing'), wa: r('identity', 'title', null, 'Listing'),
  brochure: r('identity', 'title', null, 'Listing'), creative: r('identity', 'title', null, 'Listing'), share: r('identity', 'title', null, 'Listing'),
  published: full('identity', 'none', 'Listing'), pubshare: r('identity', 'title', null, 'Listing'),
  // V6.6: what was recorded and what the app remembers of a class. One lane for each owner: record (lane D), review (lane E), picture (lane G).
  recs: r('record', 'title', 'feedback', 'Post'), rec1: r('record', 'title', 'feedback', 'Post'),
  chist: r('review', 'title', 'classes', 'Schedule'), crec: r('review', 'title', 'classes', 'Schedule'), actm: r('review', 'title', 'classes', 'Schedule'), teach: r('review', 'title', 'feedback', 'Post'),
  shr1: r('picture', 'title', 'feedback', 'Post'),
  // The coach's own look at them; a parent has the same names and never a menu (`guest` in context.tsx).
  par_open: r('parent', 'none', null, 'Listing'), par_faq: r('parent', 'title', null, 'Listing'), par_enq: r('parent', 'title', null, 'Listing'), inbox: r('parent', 'title', null, 'Support'),
} as const satisfies Record<string, Route>;
export type RouteName = keyof typeof ROUTES;
export const ROUTE_NAMES = Object.keys(ROUTES) as RouteName[];

/** Where the earlier app's own navigation lands once V6 has a screen for it. null: V6 has no such place, so the earlier screen stays. */
export const EARLIER_ROUTE: Record<EarlierScreen, RouteName | null> = {
  Today: 'today', Schedule: 'classes', Post: 'feedback', Students: 'students', Fees: 'fees', Listing: 'page', Support: 'menu',
  Profile: null, Families: null, Workshops: null, Camps: null, NeedsFeedback: null, Speak: null,
};
