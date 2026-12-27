// Moving between V6 screens, by the prototype's rules (navTo, backL and the tab bar). Pure.
import type { EarlierScreen, RouteName, Tab } from './routes';

export type Params = Record<string, string>;
export type Place = { route: RouteName; params: Params; earlier?: undefined } | { route: null; earlier: EarlierScreen; params: Params };
export type NavState = { at: Place; behind: Place[] };
export type Move =
  | { type: 'go'; route: RouteName; params?: Params } | { type: 'replace'; route: RouteName; params?: Params } | { type: 'tab'; route: Tab }
  | { type: 'to'; route: RouteName } | { type: 'back' } | { type: 'earlier'; screen: EarlierScreen; params?: Params };

const place = (route: RouteName, params: Params = {}): Place => ({ route, params });
export const START: NavState = { at: place('today'), behind: [] };
export const current = (s: NavState): Place => s.at;

/** V6.5: Back from Your page is ready never returns to the screens that only change its look, nor to Building. */
const LOOKS: (RouteName | null)[] = ['personalise', 'library', 'build'];
export function step(s: NavState, m: Move): NavState {
  switch (m.type) {
    case 'go': return { at: place(m.route, m.params), behind: s.at.route === m.route ? s.behind : [...s.behind, s.at] };
    // Back to that screen when it stands behind this one, else on to it (V6.4: Profile in Make it yours).
    case 'to': { const i = s.behind.map(p => p.route).lastIndexOf(m.route); return i < 0 ? { at: place(m.route), behind: [...s.behind, s.at].filter(p => p.route !== m.route && !(m.route === 'profprev' && LOOKS.includes(p.route))) } : { at: s.behind[i], behind: s.behind.slice(0, i) }; }
    case 'replace': return { at: place(m.route, m.params), behind: s.behind };
    case 'tab': return { at: place(m.route), behind: [] };
    case 'earlier': return { at: { route: null, earlier: m.screen, params: m.params ?? {} }, behind: [...s.behind, s.at] };
    case 'back': return s.behind.length ? { at: s.behind[s.behind.length - 1], behind: s.behind.slice(0, -1) } : START;
  }
}
