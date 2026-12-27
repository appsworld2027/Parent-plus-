// Whether a course may be shown at all: the checks of its content and of every danger named in it (check.ts, danger.ts). A file of its own beside the courses, fetched with the first one: the list of dangers is
// longer than a course, and the page a visitor opens does not wait for it (QA-DEF-1101). The loader shows nothing it has not asked here first.
import { coachTypeErrors, courseErrors } from './check';
import { PACK_MANIFESTS, type AnyPack, type AnyPackCode } from './packs/manifests';

export { coachTypeErrors, courseErrors };
// Strictest rule wins: movement in the manifest or in the content means movement.
export const strict = (pack: AnyPack): AnyPack => (pack.physical === true || !PACK_MANIFESTS[pack.code].physical ? pack : { ...pack, physical: true });
/** A course as it came from the database or the phone's own copy: null unless it is this course and fit to show. Never throws. */
export function parseCourse(code: AnyPackCode, content: unknown): AnyPack | null {
  try {
    const raw = content as AnyPack; if (!raw || typeof raw !== 'object' || raw.code !== code || raw.held !== undefined || !Number.isInteger(raw.version)) return null;
    const pack = strict({ ...raw }); return courseErrors(pack).length ? null : deepFreeze(pack);
  } catch { return null; }
}

export function deepFreeze<T>(v: T): T {
  if (v && typeof v === 'object' && !Object.isFrozen(v)) { Object.freeze(v); for (const x of Object.values(v as object)) deepFreeze(x); }
  return v;
}
