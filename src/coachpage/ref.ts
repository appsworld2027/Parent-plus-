// What a coach's link points at. Apart from the page itself: the app asks this first, to know what it must fetch (QA-DEF-1101).
import { personalisedSpaceEnabled, spaceEnv } from '../space/flag';

export const SLUG_SHAPE = /^(?=.{3,40}$)[a-z0-9]+(?:-[a-z0-9]+)*$/;
export type PageRef = { kind: 'token' | 'slug'; ref: string };
export function refFromPath(path: string): PageRef | null {
  const m = /^\/c\/([A-Za-z0-9-]+)\/?$/.exec(path); if (!m) return null;
  if (/^[A-Za-z0-9]{64}$/.test(m[1])) return { kind: 'token', ref: m[1] };
  const slug = m[1].toLowerCase(); return SLUG_SHAPE.test(slug) ? { kind: 'slug', ref: slug } : null;
}

// D-V4P-03: a token link always works (V4); a readable slug is served only with the V4+ flag on (personalisedSpace, env), so V4 stays unchanged.
export function publicRefFromPath(path: string, env: string | null | undefined = spaceEnv()): PageRef | null {
  const ref = refFromPath(path); if (!ref) return null;
  return ref.kind === 'token' || personalisedSpaceEnabled({ env, prefs: null }) ? ref : null;
}
