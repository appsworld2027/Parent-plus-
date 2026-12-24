// Arts, language and school: the V6 subjects of this lane (P288). Only this lane edits this file.
// To register a course: write packs/<code>.ts (spread its manifest: `...PACK_MANIFESTS.<code>, version: 1`), then add one loader line below.
// A held course has its loader line in ../held.ts instead, so its file is not part of the app.
// A specialisation added here needs the same row in src/library/data/specialisations.json (tests/library.test.ts).
import type { ExpertisePack } from '../../types';
import { manifest as m } from '../build';

export const ARTS_LANGUAGE_MANIFESTS = {
  painting: m('painting', 'Painting', false, ['painting', 'painter', 'paint'], { watercolour: ['watercolor', 'water colour', 'water color'], 'acrylic painting': ['acrylic'], 'poster colour': ['poster color'], 'folk painting': ['warli', 'madhubani'] }),
  craft: m('craft', 'Craft', false, ['craft', 'crafts', 'paper craft', 'origami'], { 'paper craft': [], origami: ['paper folding'], 'clay modelling': ['clay modeling', 'pottery'], 'best from waste': ['best out of waste'], 'thread craft': ['weaving', 'embroidery', 'sewing'] }),
  calligraphy: m('calligraphy', 'Calligraphy', false, ['calligraphy', 'brush lettering'], { 'brush lettering': [], 'broad pen': [], 'devanagari calligraphy': ['hindi calligraphy'] }),
  sketching: m('sketching', 'Sketching', false, ['sketching', 'pencil sketching'], { shading: ['pencil shading'], portrait: ['portraits'], perspective: [], 'outdoor sketching': ['urban sketching'] }),
  spoken_english: m('spoken_english', 'Spoken English', false, ['spoken english', 'english speaking', 'english conversation'], { conversation: [], 'public speaking': [], pronunciation: [], 'interview practice': ['interview preparation'] }),
  hindi: m('hindi', 'Hindi', false, ['hindi', 'varnamala'], { 'spoken hindi': [], 'hindi reading': ['matra'], 'hindi writing': [], 'hindi stories and poems': [] }),
  singing: m('singing', 'Singing', false, ['singing', 'singer', 'vocal', 'vocals'], { 'hindustani vocal': [], 'carnatic vocal': [], 'western vocals': ['western vocal'], 'song and performance': [] }),
};
export const ARTS_LANGUAGE_LOADERS: Partial<Record<keyof typeof ARTS_LANGUAGE_MANIFESTS, () => Promise<ExpertisePack>>> = {
  painting: () => import('../painting').then(p => p.painting),
  craft: () => import('../craft').then(p => p.craft),
  calligraphy: () => import('../calligraphy').then(p => p.calligraphy),
  sketching: () => import('../sketching').then(p => p.sketching),
  spoken_english: () => import('../spoken_english').then(p => p.spokenEnglish),
  hindi: () => import('../hindi').then(p => p.hindi),
  singing: () => import('../singing').then(p => p.singing),
};
