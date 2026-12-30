// Tells the desk which engines there are, for their names and for whether a score of theirs counts ("The engine was not sure"). Both tabs ask; the cloud's engines are asked for again as long as they are missing.
import { transcribers } from '../hear/list.ts';
import type { Lab } from '../tab.ts';
import type { Desk } from './desk.ts';

const state = new WeakMap<Desk, 'asking' | 'known'>();
export function learn(lab: Lab, desk: Desk): void {
  if (state.has(desk)) return; state.set(desk, 'asking');
  void transcribers(lab).then(list => { desk.know(list.map(t => t.option)); if (list.some(t => t.option.place === 'cloud')) state.set(desk, 'known'); else state.delete(desk); }, () => { state.delete(desk); });
}
