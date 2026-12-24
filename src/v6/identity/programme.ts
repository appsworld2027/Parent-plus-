// The words of the programme brochure, once: its screen and its PDF both read them here, so the file is the brochure the coach saw (QA-DEF-13576). Pure.
import type { ProgrammeSheet } from '../../creative/types';
import type { Words } from '../../library';

type About = { subject: string; name: string; gains: readonly string[]; /** '' when not known. */ age: string; daysAWeek: number; minutes: number | null };
export function programmeWords(f: About, t: Words): ProgrammeSheet {
  const glance = [f.age && t('brochure.age', { ages: f.age }), f.daysAWeek === 1 ? t('brochure.one-day') : f.daysAWeek && t('brochure.days', { n: f.daysAWeek }), f.minutes && t('brochure.minutes', { n: f.minutes })].filter(Boolean).join(' · ');
  return { title: t('brochure.subject-programme', { subject: f.subject }), by: t('common.with-coach-name', { name: f.name }), gainTitle: t('brochure.what-your-child-will-gain'), gains: f.gains, glanceTitle: t('common.at-a-glance'), glance: glance || t('brochure.nothing-yet'),
    timesTitle: t('brochure.class-times'), scan: t('card.scan-to-enquire') };
}
