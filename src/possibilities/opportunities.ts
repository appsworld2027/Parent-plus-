// Requirements 6.02–6.10: ideas "to consider" from the coach's expertise pack. Never demand, never local market claims;
// every idea names its evidence from the coach's own data (the subject they teach, a free block in their schedule).
import type { ExpertisePack } from '../curriculum';
import { buildPlan } from '../teaching';
import type { BatchDraft, FreeWindow, Opportunity, OpportunityKind, OpportunityOptions, TrialConcept, TrialStage } from './types';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, six: 6, eight: 8 };
export const SAFETY_NOTE = 'Supervise closely';
const PLAN_MIN = 10, PLAN_MAX = 240; // planner limits (src/teaching/planner.ts)

// Honest copy (PRD P4, QA #448). Every shown string (title, note, evidence) is checked against `facts` only: values from
// the coach's own data (free-window times) and values the engine computed (trial minutes, programme weeks). Never against
// the pack text or the idea's own evidence. Blocks: an unbacked number (grouping like 1,500 normalised first), non-Latin
// digits, a number word or vague quantity before people, and demand-style claims. Returns why, or null when honest.
const NUMBER_WORD = /\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|hundred|dozens?|several|many|most|all|lots of|plenty of)\s+(of\s+)?(the\s+)?(local\s+)?(parents|families|students|learners|children|kids|people|coaches|enquiries|requests)\b/i;
const CLAIM = /\b(asked|asking|enquir\w*|requests?|requested|wants?|wanted|keen|interested|waiting list|demand\w*|popular|bestselling|trending|sought[- ]after)\b/i;
export function copyClaimError(text: string, facts: string[]): string | null {
  if (/[^\P{Nd}0-9]/u.test(text)) return 'uses digits we cannot check';
  const nums = (t: string) => (t.replace(/(\d),(?=\d)/g, '$1').match(/\d+/g) ?? []);
  const backed = new Set(facts.flatMap(nums));
  const unbacked = nums(text).filter(n => !backed.has(n));
  if (unbacked.length) return `states a number not from your data (${unbacked.join(', ')})`;
  if (NUMBER_WORD.test(text)) return 'states a count of people we cannot know';
  if (CLAIM.test(text)) return 'claims interest or demand we cannot know';
  return null;
}

const subject = (pack: ExpertisePack) => pack.code === 'general' ? 'your classes' : pack.label.toLowerCase();
const because = (pack: ExpertisePack) => pack.code === 'general' ? 'From general ideas for your classes' : `You teach ${subject(pack)}`;
const weeksIn = (title: string): number | null => { const m = title.toLowerCase().match(/\b(\w+)-week\b/); return m ? (WEEKS[m[1]] ?? (Number(m[1]) || null)) : null; };
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const listMonths = (ms: number[]) => { const n = ms.map(m => MONTHS[m - 1]); return n.length <= 1 ? n.join('') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`; };

// 6.05: the pack's intro session (first template of roadmap week 1), 45 min for physical packs, else 30.
// Physical packs show specific exercises only when age band and equipment are set (P12, D-V4P-06).
export function trialConcept(pack: ExpertisePack, opts: Pick<OpportunityOptions, 'ageBand' | 'equipment'> = {}): TrialConcept {
  const templateId = pack.roadmaps[0]?.weeks[0]?.templateIds[0] ?? pack.sessionTemplates[0]?.id;
  const minutes = pack.physical ? 45 : 30;
  const plan = buildPlan({ pack, minutes, templateId, ageBand: opts.ageBand, equipment: opts.equipment });
  const specific = !pack.physical || (!!opts.ageBand && !!opts.equipment?.length);
  let stages: TrialStage[] = plan.stages.map(s => ({ kind: s.kind, title: s.title, minutes: s.minutes, steps: [...s.steps] }));
  if (!specific) {
    const warm = stages.find(s => s.kind === 'warmup') ?? stages[0];
    stages = [{ ...warm }, { kind: 'observe', title: 'Observe and note', minutes: minutes - warm.minutes, steps: plan.observe.map(o => `Notice ${o}`) }];
  }
  return { templateId: plan.templateId, title: plan.title, objective: plan.objective, minutes, stages, specific, safetyNote: pack.physical ? SAFETY_NOTE : null };
}

// 6.08: online or hybrid only where the pack allows; otherwise say why (shown instead of the idea).
export function onlineNotSuggested(pack: ExpertisePack): string | null {
  return pack.opportunities.onlineAllowed ? null : `Online classes are not suggested for ${subject(pack)} because learners need supervision in person.`;
}

export function opportunities(pack: ExpertisePack, windows: FreeWindow[], opts: OpportunityOptions = {}): Opportunity[] {
  const o = pack.opportunities, base = because(pack), out: Opportunity[] = [];
  const add = (kind: OpportunityKind, title: string, note: string, evidence: string, convertible = true, facts: string[] = []) => {
    if ([title, note, evidence].some(t => copyClaimError(t, facts))) return; // fail closed: an idea that invents a count or claim is never shown
    out.push({ id: `${pack.code}:${kind}:${slug(title)}`, kind, title, note, evidence, label: 'to consider', draft: convertible ? { name: title, programmeWeeks: weeksIn(title), minutes: pack.physical ? 45 : 60 } : null });
  };

  // 6.02 only when a weekend block is free in Coach Plus (the evidence for suggesting a weekend).
  const weekend = windows.find(w => w.weekend);
  if (weekend) for (const t of o.weekend) add('weekend', t, 'Weekend programme', `${base}, and ${weekend.day} ${weekend.from}–${weekend.to} is free in Coach Plus.`, true, [weekend.from, weekend.to]);
  add('one_to_one', o.oneToOne, 'One-to-one', `${base}.`);                                                          // 6.03
  for (const t of o.short) { const w = weeksIn(t); add('short', t, w ? `${w}-week programme` : 'Short programme', `${base}.`, true, [String(w ?? '')]); } // 6.04
  const trial = trialConcept(pack, opts);                                                                             // 6.05
  add('trial', 'Trial class', `${trial.minutes} minutes · ${trial.stages.map(s => s.title).join(' → ')}`, `${base}; built from your first roadmap session.`, false, [String(trial.minutes)]);
  if (opts.month && opts.month >= 1 && opts.month <= 12)                                                              // 6.06
    for (const s of o.seasonal) if (s.months.includes(opts.month)) add('seasonal', s.idea, 'Seasonal', `${base}; shown in ${listMonths(s.months)}.`);
  add('advanced', o.advanced, 'Advanced programme', `${base}.`);                                                     // 6.07
  if (o.onlineAllowed) add('online', 'Online or hybrid classes', `A format that suits ${subject(pack)}`, `${base}.`);  // 6.08
  for (const c of o.complementary) add('complementary', c, `Goes well with ${subject(pack)}`, `${base}.`);           // 6.09
  return out;
}

// 6.10: "Turn into a batch" pre-fills the existing add-batch form (name, duration). Pure: nothing is saved here.
// Class length: the coach's typical length when known, else 45 min for a physical pack and 60 otherwise.
export function toBatchDraft(opportunity: Opportunity, opts: { typicalMinutes?: number } = {}): BatchDraft {
  if (!opportunity.draft) throw new Error('This idea cannot be turned into a batch.');
  const t = opts.typicalMinutes;
  const minutes = t !== undefined && Number.isFinite(t) && t > 0 ? Math.min(PLAN_MAX, Math.max(PLAN_MIN, Math.round(t))) : opportunity.draft.minutes;
  return { name: opportunity.draft.name, minutes, programmeWeeks: opportunity.draft.programmeWeeks, saved: false };
}
