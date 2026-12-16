// 8.06 (P163): "add a programme from my roadmap". Pure. The approved roadmap themes (RoadmapStudio approvedThemes) become one programme:
// the class group's name, with up to five themes as what learners take away. Only APPROVED themes are ever passed in, and the result goes
// through validatePageV2 like any typed programme, so child names, contacts and claims are refused by the same rules.
import type { PageV2Values, Programme } from './pageV2';

const MAX_PROGRAMMES = 6, MAX_OUTCOMES = 5, OUTCOME_CHARS = 80, NAME_CHARS = 60;
export function programmeFromRoadmap(className: string, approvedThemes: readonly string[] | null | undefined): Programme | null {
  const seen = new Set<string>(), outcomes: string[] = [];
  for (const t of approvedThemes ?? []) {
    const o = String(t ?? '').trim().slice(0, OUTCOME_CHARS).trim(); const k = o.toLowerCase();
    if (o && !seen.has(k)) { seen.add(k); outcomes.push(o); }
    if (outcomes.length === MAX_OUTCOMES) break;
  }
  if (!outcomes.length) return null;
  return { name: String(className ?? '').trim().slice(0, NAME_CHARS).trim() || 'My programme', outcomes };
}
// Returns the same object when nothing is added (nothing approved, same name already shown, or already six programmes).
export function addRoadmapProgramme(v: PageV2Values, className: string, approvedThemes: readonly string[] | null | undefined): PageV2Values {
  const p = programmeFromRoadmap(className, approvedThemes);
  if (!p || v.programmes.length >= MAX_PROGRAMMES || v.programmes.some(x => x.name.trim().toLowerCase() === p.name.toLowerCase())) return v;
  return { ...v, programmes: [...v.programmes, p] };
}
