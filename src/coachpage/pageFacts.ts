// W3.2 (10.04, 10.06, 10.09): the FAQ facts of the V4+ public page, built ONLY from the published page record (never the draft) plus the published custom answers.
// Pure. Facts that fail the public-text rules are dropped by the FAQ engine (safeFact), so the chips can never show contact details or a child's name.
import { fromSharedPage, type FaqFacts } from '../faq';
import { MODE_LABELS, type PublicPageV2 } from './pageV2';

export function faqFactsFromPage(p: PublicPageV2, answers: Partial<Record<string, string>> | null | undefined): FaqFacts {
  const f = fromSharedPage({ coach_name: p.coach_name, activity: p.activity, about: p.about, age_group: p.age_group, area: p.area, price_note: p.price_note }, answers ?? null);
  if (p.experience) f.experience = p.experience;
  if (p.qualifications) f.qualifications = p.qualifications;
  if (p.teaching_modes.length) f.mode = p.teaching_modes.map(m => MODE_LABELS[m]).join(', ');
  if (p.timings.length) {
    f.days = [...new Set(p.timings.map(t => t.day))]; f.times = [...new Set(p.timings.map(t => t.time))];
    const mins = [...new Set(p.timings.map(t => t.minutes))]; f.durationMinutes = mins.length === 1 ? mins[0] : null;
    const open = p.timings.filter(t => t.seats !== null).map(t => `${t.seats} seats open in ${t.label}`); if (open.length) f.seats = open.join('; ');
  }
  return f;
}
