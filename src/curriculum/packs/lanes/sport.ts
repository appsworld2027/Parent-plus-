// Sport and movement: the V6 subjects of this lane (P289). Only this lane edits this file.
// To register a course: write packs/<code>.ts (spread its manifest: `...SPORT_MANIFESTS.<code>, version: 1`), add `'pack:<code>'` rules to
// packs/safety.ts (without them the course is refused), then add one loader line below.
// A held course has its loader line in ../held.ts instead, so its file is not part of the app.
// A specialisation added here needs the same row in src/library/data/specialisations.json (tests/library.test.ts).
import type { ExpertisePack } from '../../types';
import { hold, manifest as m } from '../build';

export const SPORT_MANIFESTS = {
  // Held (P125, 23 Dec 2026): the coach gets the general course until the founder has read and published it (founder, 24 Dec 2026: they read every course, sport included).
  swimming: hold(m('swimming', 'Swimming', true, ['swimming', 'swim', 'swimmer'], { 'water confidence': ['water safety'], 'learn to swim': ['swimming for beginners'], 'swimming strokes': ['stroke development'] }), 'The founder must read it first.'),
  cricket: m('cricket', 'Cricket', true, ['cricket', 'cricketer', 'batting', 'bowling'], { 'batting': ['batsman'], 'bowling': ['bowler'], 'fielding': [], 'wicketkeeping': ['wicket keeping', 'wicketkeeper'] }),
  badminton: m('badminton', 'Badminton', true, ['badminton', 'shuttlecock'], { 'badminton singles': [], 'badminton doubles': [] }),
  tennis: m('tennis', 'Tennis', true, ['tennis', 'lawn tennis'], { 'mini tennis': ['junior tennis'], 'tennis match play': ['tennis singles', 'tennis doubles'] }),
  basketball: m('basketball', 'Basketball', true, ['basketball', 'hoops'], { 'mini basketball': ['junior basketball'], 'basketball handling': ['basketball dribbling'], 'basketball shooting': [] }),
};
export const SPORT_LOADERS: Partial<Record<keyof typeof SPORT_MANIFESTS, () => Promise<ExpertisePack>>> = {
  cricket: () => import('../cricket').then(p => p.cricket),
  badminton: () => import('../badminton').then(p => p.badminton),
  tennis: () => import('../tennis').then(p => p.tennis),
  basketball: () => import('../basketball').then(p => p.basketball),
};
