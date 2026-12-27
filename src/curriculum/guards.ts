// Content safety controls (requirement 16.12; principles P3, P4, P6, P12). Every pack string passes these.
import { looksLikeContact } from '../coachpage/page';
import type { ExpertisePack, StageKind } from './types';

// P3: coach-facing copy is about pride, not selling.
const SALES = /\b(marketing|sales|funnel|lead generation|generate leads|business setup|monetis(?:e|ation)|monetiz(?:e|ation)|upsell)\b/i;
// P4: never invent demand, results, credentials, reviews or urgency.
const FABRICATION = /\b(high demand|in[- ]demand|guarantee[ds]?|guaranteed|certified|certificated|accredited|best in|top[- ]rated|rated|students love|parents love|limited seats|hurry|only \d+ seats|#1|number one)\b/i;

export function textGuardError(text: string): string | null {
  if (SALES.test(text)) return 'uses sales language';
  if (FABRICATION.test(text)) return 'claims something we cannot know (demand, results, ratings or urgency)';
  if (looksLikeContact(text)) return 'contains contact details or a link';
  return null;
}

const REQUIRED_STAGES: StageKind[] = ['warmup', 'close'];

// Walks every string in the pack and checks structure. Returns readable errors naming the field.
// In every course (QA-DEF-13464; before, movement only): who watches and what is needed. The `supervised` flag is invisible to a reader, so the shown text must also say who watches (04 section 6 item 5).
// "nothing needed" is an answer; an empty list or a blank word is not. The database asks the same (library_course_care, candidate 202612254430).
const SUPERVISION_WORDS = /\b(coach|adult|supervis\w+|spotter|helper)\b/i;
export function packGuardErrors(pack: ExpertisePack): string[] {
  const errors: string[] = [];
  const walk = (value: unknown, path: string) => {
    if (typeof value === 'string') { const e = path.endsWith('.id') || path.includes('templateIds') || path.includes('.tags.') ? null : textGuardError(value); if (e) errors.push(`${path} ${e}: "${value}"`); return; }
    if (Array.isArray(value)) { value.forEach((v, i) => walk(v, `${path}[${i}]`)); return; }
    if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) walk(v, path ? `${path}.${k}` : k);
  };
  // keywords and specialisation synonyms are classifier input, not copy shown to anyone.
  const { keywords: _k, specialisations: _s, ...shown } = pack;
  walk(shown, '');

  const ids = new Set<string>();
  pack.sessionTemplates.forEach((t, i) => {
    const at = `sessionTemplates[${i}] (${t.id})`;
    if (ids.has(t.id)) errors.push(`${at} duplicate id`);
    ids.add(t.id);
    for (const kind of REQUIRED_STAGES) if (!t.stages.some(s => s.kind === kind)) errors.push(`${at} needs a ${kind} stage`);
    t.stages.forEach((s, j) => { if (!(s.weight > 0)) errors.push(`${at} stage ${j} weight must be positive`); if (!s.steps.length) errors.push(`${at} stage ${j} needs steps`); });
    if (!t.observe.length) errors.push(`${at} needs observation areas`);
    if (!t.ageBands.length) errors.push(`${at} needs an age band`);
    if (!SUPERVISION_WORDS.test(t.stages.flatMap(st => st.steps).join(' '))) errors.push(`${at} must say in words who supervises`);
    if (!t.equipment.some(e => e.trim())) errors.push(`${at} must list its equipment (or "nothing needed")`);
  });
  const activityIds = new Set<string>();
  pack.activities.forEach((a, i) => {
    const at = `activities[${i}] (${a.id})`;
    if (activityIds.has(a.id)) errors.push(`${at} duplicate id`);
    activityIds.add(a.id);
    if (!(a.minutes > 0 && a.minutes <= 30)) errors.push(`${at} minutes must be 1 to 30`);
    if (!a.steps.length) errors.push(`${at} needs steps`);
    if (!a.supervised) errors.push(`${at} must be supervised`);
    if (!a.ageBands.length) errors.push(`${at} needs an age band`);
    if (!a.equipment.some(e => e.trim())) errors.push(`${at} must list its equipment (or "nothing needed")`);
    if (!SUPERVISION_WORDS.test([...a.preparation, ...a.steps].join(' '))) errors.push(`${at} must say in words who supervises`);
  });
  pack.roadmaps.forEach((r, i) => {
    if (r.weeks.length !== 4) errors.push(`roadmaps[${i}] needs exactly 4 weeks`);
    r.weeks.forEach((w, j) => w.templateIds.forEach(id => { if (!ids.has(id)) errors.push(`roadmaps[${i}].weeks[${j}] points at ${id}, which is not a template`); }));
  });
  if (pack.physical && !pack.review.safetyChecked) errors.push('review: a physical pack must be safety checked');
  return errors;
}
