// Sport and movement: the V6 subjects of this lane (P289). Only this lane edits this file.
// To register a course: write packs/<code>.ts (spread its manifest: `...PACK_MANIFESTS.<code>, version: 1`), add `'pack:<code>'` rules to
// packs/safety.ts (without them the course is refused), then add one loader line below.
// A specialisation added here needs the same row in src/library/data/specialisations.json (tests/library.test.ts).
import type { ExpertisePack } from '../../types';
import { manifest as m } from '../build';

export const SPORT_MANIFESTS = {
  swimming: m('swimming', 'Swimming', true, ['swimming', 'swim', 'swimmer']),
  cricket: m('cricket', 'Cricket', true, ['cricket', 'cricketer', 'batting', 'bowling']),
  badminton: m('badminton', 'Badminton', true, ['badminton', 'shuttlecock']),
  tennis: m('tennis', 'Tennis', true, ['tennis', 'lawn tennis']),
  basketball: m('basketball', 'Basketball', true, ['basketball', 'hoops']),
};
export const SPORT_LOADERS: Partial<Record<keyof typeof SPORT_MANIFESTS, () => Promise<ExpertisePack>>> = {
  // cricket: () => import('../cricket').then(p => p.cricket),
};
