// The two parts of Feedback (V6.6-CHG-50): After class and To parents. The one the coach chose stays while they are signed in, as in V6.6.
import type { Params } from '../shell/nav';
import { seen } from '../shell/seen';

export type Pane = 'rev' | 'msg';
let chosen: { pane: Pane; /** The place in the app where it was tapped: Back to it finds it as it was left. */ at: Params | null } = { pane: 'rev', at: null };
export const forgetPane = () => { chosen = { pane: 'rev', at: null }; };
seen.onForget(forgetPane);
export const choosePane = (pane: Pane, at: Params | null = null) => { chosen = { pane, at }; };
/** Opened for a class, a child or a review it is about a message, unless it says otherwise. */
export function paneOf(params: Params): Pane {
  if (chosen.at === params) return chosen.pane;
  if (params.pane === 'rev' || params.pane === 'msg') return params.pane;
  return params.batch || params.session || params.student || params.review ? 'msg' : chosen.pane;
}
