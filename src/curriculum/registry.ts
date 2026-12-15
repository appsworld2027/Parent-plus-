// Pack registry (BUILD-PLAN W5.1; ARCHITECTURE 17.1, 17.7): pack code → loader. Only `general` and the manifests are in the
// first bundle; every other pack is a dynamic import() fetched on first use. Adding a pack = a packs/<code>.ts file, a manifest
// row in packs/manifests.ts and one line here.
import { general } from './packs/general';
import type { AnyPack, AnyPackCode } from './packs/manifests';

export { ALL_PACK_CODES, LATER_PACK_CODES, PACK_MANIFESTS } from './packs/manifests';
export type { AnyPack, AnyPackCode, LaterPackCode, PackManifest } from './packs/manifests';

export type PackLoader = () => Promise<AnyPack>;
export const PACK_LOADERS: Record<AnyPackCode, PackLoader> = {
  general: async () => general,
  drawing: () => import('./packs/drawing').then(m => m.drawing),
  phonetics: () => import('./packs/phonetics').then(m => m.phonetics),
  gymnastics: () => import('./packs/gymnastics').then(m => m.gymnastics),
  football: () => import('./packs/football').then(m => m.football),
  dance: () => import('./packs/dance').then(m => m.dance),
  music: () => import('./packs/music').then(m => m.music),
  chess: () => import('./packs/chess').then(m => m.chess),
  maths: () => import('./packs/maths').then(m => m.maths),
  storytelling: () => import('./packs/storytelling').then(m => m.storytelling),
  yoga: () => import('./packs/yoga').then(m => m.yoga),
  handwriting: () => import('./packs/handwriting').then(m => m.handwriting),
  tuition: () => import('./packs/tuition').then(m => m.tuition),
  skating: () => import('./packs/skating').then(m => m.skating),
  martial_arts: () => import('./packs/martial_arts').then(m => m.martialArts),
};
