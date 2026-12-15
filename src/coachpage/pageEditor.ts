// W3.2 page editor rules (8.01, 8.04, 8.10, 8.11). Pure. The editor and the live preview use the same validators as publish (the server decides).
import type { AccentKey } from '../curriculum';
import { validatePage, type PageValues } from './page';
import { validatePageV2, type PageTiming, type PageV2Values, type PublicPageV2 } from './pageV2';

export type EditorCtx = { coachName: string; themeKey: AccentKey | null; pack: string; photoUrl: string | null; timings: PageTiming[] };
// 8.10: one error map for every field of both forms, keyed like the server's field_errors.
export const editorErrors = (v1: PageValues, v2: PageV2Values, roster: string[]): Record<string, string> => ({ ...validatePage(v1, roster), ...validatePageV2(v2, roster, v1) });

// 8.11: the draft as the guest would read it. Same whitelist as PublicPageV2; blank programmes and outcomes are dropped as publish drops them.
export function previewPage(v1: PageValues, v2: PageV2Values, ctx: EditorCtx): PublicPageV2 {
  const t = (s: string) => s.trim();
  return { coach_name: ctx.coachName, activity: t(v1.activity), about: t(v1.about), age_group: t(v1.age_group), area: t(v1.area), price_note: t(v1.price_note),
    experience: t(v2.experience), qualifications: t(v2.qualifications), philosophy: t(v2.philosophy), teaching_modes: [...v2.teaching_modes], contact_channels: [...v2.contact_channels],
    programmes: v2.programmes.map(p => ({ name: t(p.name), outcomes: p.outcomes.map(t).filter(Boolean) })).filter(p => p.name),
    slug: t(v2.slug) || null, photo_url: ctx.photoUrl, theme_key: ctx.themeKey, pack: ctx.pack, timings: ctx.timings };
}

// 8.01 / 8.04: a suggestion only fills an empty field; the coach's own text is never replaced. `prefilled` names the fields that took a suggestion.
export function seedValues(current: PageValues, draft: { values: PageValues; prefilled: (keyof PageValues)[] }): { values: PageValues; prefilled: (keyof PageValues)[] } {
  const values = { ...current }, prefilled: (keyof PageValues)[] = [];
  for (const k of Object.keys(current) as (keyof PageValues)[]) if (!current[k].trim() && draft.values[k]?.trim()) { values[k] = draft.values[k]; prefilled.push(k); }
  return { values, prefilled };
}
