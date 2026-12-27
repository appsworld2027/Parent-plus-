// Courses that wait for a named person to read them. Nothing in the app may import this file: whatever the app can import() lies in the public web build.
// Only the tests and scripts/build-course-seed.mjs read it, so a held course is still checked and still has its database load file.
// To hold a course: `hold(m(…), 'reason')` in its lane file and move its loader line here. To release it: move the line back and take `hold` away.
import type { PackCode } from '../types';
import type { AnyPack } from './manifests';

export const HELD_LOADERS: Partial<Record<PackCode, () => Promise<AnyPack>>> = {
  swimming: () => import('./swimming').then(p => p.swimming),
};
