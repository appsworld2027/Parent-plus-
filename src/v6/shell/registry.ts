// The only place that knows the lanes.
import { lane as classes } from '../classes';
import { lane as growth } from '../growth';
import { lane as identity } from '../identity';
import { lane as invited } from '../invited';
import { lane as look } from '../look';
import { lane as parent } from '../parent';
import { lane as students } from '../students';
import { lane as today } from '../today';
import { lane as week } from '../week';
import type { LaneModule, V6Screen } from './lane';
import { ROUTES, type Lane, type RouteName } from './routes';

export const lanes: Record<Lane, LaneModule> = { look, week, invited, today, classes, students, identity, growth, parent };
/** Lanes that may ask for a first screen, in the order they are asked. */
export const START_ORDER: readonly Lane[] = ['invited', 'week', 'look'];
export function screenFor(route: RouteName, from: Record<Lane, LaneModule> = lanes): V6Screen | null {
  const owner = ROUTES[route].lane;
  return owner === 'setup' ? null : from[owner].screens[route] ?? null;
}
export const publicPage = () => lanes.parent.publicPage ?? null;
