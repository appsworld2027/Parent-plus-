// 13.10: what a family reads in the Parent app about this month's programme. Built from the APPROVED teaching path only (the parent
// path function returns the approved version, never a draft). One wording with the coach side (teachingpath/bridge programmeSummary):
// "This month we explore: …". Defensive on the parent side: a theme that carries an email, link or phone number is dropped; at most 6
// themes, 60 characters each. No child names, counts or dates are ever added here.
import type { Stage } from '../teachingpath/path';

export const MAX_SUMMARY_THEMES = 6, MAX_THEME_CHARS = 60;
const contactInText = (t: string) => /@|https?:|www\./i.test(t) || /\d(?:[^\d]{0,3}\d){9,}/.test(t);

export function parentProgrammeSummary(stages: readonly Pick<Stage, 'name'>[] | null | undefined): string | null {
  const seen = new Set<string>(); const out: string[] = [];
  for (const s of stages ?? []) {
    const raw = typeof s?.name === 'string' ? s.name.trim().replace(/\s+/g, ' ') : '';
    if (!raw || contactInText(raw)) continue;
    const name = [...raw].slice(0, MAX_THEME_CHARS).join(''), key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key); out.push(name);
    if (out.length === MAX_SUMMARY_THEMES) break;
  }
  return out.length ? `This month we explore: ${out.join(', ')}.` : null;
}
