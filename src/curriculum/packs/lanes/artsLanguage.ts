// Arts, language and school: the V6 subjects of this lane (P288). Only this lane edits this file.
// To register a course: write packs/<code>.ts (spread its manifest: `...PACK_MANIFESTS.<code>, version: 1`), then add one loader line below.
// A specialisation added here needs the same row in src/library/data/specialisations.json (tests/library.test.ts).
import type { ExpertisePack } from '../../types';
import { manifest as m } from '../build';

export const ARTS_LANGUAGE_MANIFESTS = {
  painting: m('painting', 'Painting', false, ['painting', 'painter']),
  craft: m('craft', 'Craft', false, ['craft', 'crafts', 'paper craft', 'origami']),
  calligraphy: m('calligraphy', 'Calligraphy', false, ['calligraphy', 'brush lettering']),
  sketching: m('sketching', 'Sketching', false, ['sketching', 'pencil sketching']),
  spoken_english: m('spoken_english', 'Spoken English', false, ['spoken english', 'english speaking', 'english conversation']),
  hindi: m('hindi', 'Hindi', false, ['hindi', 'varnamala']),
  singing: m('singing', 'Singing', false, ['singing', 'singer', 'vocals']),
};
export const ARTS_LANGUAGE_LOADERS: Partial<Record<keyof typeof ARTS_LANGUAGE_MANIFESTS, () => Promise<ExpertisePack>>> = {
  // painting: () => import('../painting').then(p => p.painting),
};
