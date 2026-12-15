// Requirements 6.02–6.10: ideas "to consider" from the coach's expertise pack. Never demand, never local market claims;
// every idea names its evidence from the coach's own data (the subject they teach, a free block in their schedule).
import { BAND_MIN_AGE, claimError, gateActivity, PACKS, preGateTemplates, type ExpertisePack } from '../curriculum';
import { buildPlan } from '../teaching';
import type { BatchDraft, FreeWindow, Opportunity, OpportunityKind, OpportunityOptions, TrialConcept, TrialStage } from './types';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, six: 6, eight: 8 };
export const SAFETY_NOTE = 'Supervise closely';
const PLAN_MIN = 10, PLAN_MAX = 240; // planner limits (src/teaching/planner.ts)

// Honest copy (PRD P3, P4; QA on #448 and #460). Every shown string (title, note, evidence) is checked: non-Latin digits
// and the shared claim list first (src/curriculum/claims.ts: any count of people, whatever its form, and demand, praise,
// rating or urgency claims); then every remaining number must be backed by a same-unit fact from the coach's own data or
// the engine ("₹1500") or be descriptive (DESCRIPTIVE above). Returns why, or null.
// Descriptive numbers (never counts of people; claimError catches those first): age/grade/level/step-style labels, lengths
// and units ("45-minute", "42 sounds", "3 sets of 10"), pencil grades and paper sizes ("2B", "A4"), 2D/3D, times and ratios.
const UNITS = 'd|b|h|minutes?|mins?|hours?|hrs?|seconds?|secs?|days?|weeks?|months?|sounds?|letters?|words?|jumps?|rolls?|reps?|sets?|rounds?|times?|steps?|cones?|pencils?|sheets?|pages?|colou?rs?|shapes?|lines?|balls?|mats?|cards?|beads?|blocks?|pieces?|metres?|meters?|cm|kg';
const DESCRIPTIVE = new RegExp([
  String.raw`\b\d+\s+sets?\s+of\s+\d+\b`, String.raw`\b\d+\+\s*(?:years?|yrs?)\b`, // "6+ years" is an age form, like "Ages 5+"
  String.raw`\b(?:ages?|grades?|class|std\.?|standard|level|step|week|unit|term|chapter|lesson|module|book|stage|part|sets?\s+of)\s*\d+(?:\s*[-–]\s*\d+)?\+?`,
  String.raw`\b\d+(?:\.\d+)?\s*-?\s*(?:${UNITS})\b`,
  String.raw`\bA[0-6]\b`, String.raw`\b\d{1,2}:\d{2}\b`, String.raw`\b\d+:\d+\b`,
].join('|'), 'gi');
const ungroup = (t: string) => t.replace(/(\d),(?=\d{2,3}\b)/g, '$1');
const escape = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function copyClaimError(text: string, facts: string[]): string | null {
  if (/[^\P{Nd}0-9]/u.test(text)) return 'uses digits we cannot check';
  // Facts first (P147 round 3): a backed value ("₹400" from the coach's own data) is not a promise, so it is removed
  // before the claim list runs; "Earn ₹400 per class you teach" is honest when ₹400 is the coach's fee.
  let rest = ungroup(text);
  for (const f of facts.map(ungroup).filter(f => /\d/.test(f))) rest = rest.replace(new RegExp(`(?<!\\d)${escape(f)}(?!\\d)`, 'g'), ' ');
  const claim = claimError(rest);
  if (claim) return claim;
  rest = rest.replace(DESCRIPTIVE, ' ');
  const unbacked = rest.match(/\d+/g);
  return unbacked ? `states a number not from your data (${unbacked.join(', ')})` : null;
}

// Build-time pack lint (QA on #448 and #460): walks every string in the shown sections of a pack (its label, copy,
// opportunities, welcome kit and FAQ defaults), so a new field is covered without being listed. Names each string the
// runtime guard would drop. Teaching steps are checked by the curriculum pack guard (packGuardErrors), not here.
export const LINTED_SECTIONS = ['label', 'copy', 'opportunities', 'welcomeKit', 'faqDefaults'] as const;
export function packCopyErrors(pack: ExpertisePack): string[] {
  const out: string[] = [];
  const walk = (value: unknown, path: string) => {
    if (typeof value === 'string') { const e = copyClaimError(value, []); if (e) out.push(`${path} "${value}": ${e}`); return; }
    if (Array.isArray(value)) { value.forEach((v, i) => walk(v, `${path}[${i}]`)); return; }
    if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) walk(v, `${path}.${k}`);
  };
  for (const section of LINTED_SECTIONS) walk(pack[section], section);
  return out;
}
// Lint over every key of the packs given (default: all of PACKS, later packs included). Only packs with errors appear.
export function allPackCopyErrors(packs: Record<string, ExpertisePack> = PACKS): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [code, pack] of Object.entries(packs)) { const e = packCopyErrors(pack); if (e.length) out[code] = e; }
  return out;
}

const subject = (pack: ExpertisePack) => pack.code === 'general' ? 'your classes' : pack.label.toLowerCase();
const because = (pack: ExpertisePack) => pack.code === 'general' ? 'From general ideas for your classes' : `You teach ${subject(pack)}`;
const weeksIn = (title: string): number | null => { const m = title.toLowerCase().match(/\b(\w+)-week\b/); return m ? (WEEKS[m[1]] ?? (Number(m[1]) || null)) : null; };
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const listMonths = (ms: number[]) => { const n = ms.map(m => MONTHS[m - 1]); return n.length <= 1 ? n.join('') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`; };

// 6.05: a 30-minute trial (45 for a physical pack) from the first template, in roadmap order, that the shared curriculum
// safety gate allows (P12, D-V4P-06; src/curriculum/packs/safety.ts, never a local copy; P147 on #465). While age or kit is
// unknown: only preGateTemplates (fixed pre-gate kit, no gated skill), narrowed by the stated age band (no age: the template
// must serve every band the pack serves) and any stated kit. Once both are
// known: the template serves that band, needs only the stated kit, and gateActivity allows its text for that age and kit.
// A template the planner refuses is skipped. Never throws, never an unsafe template: nothing fits = NO_SAFE_TRIAL.
export const NO_SAFE_TRIAL = 'Supervise closely: no safe trial idea for this age group and equipment yet. Choose the age group and the equipment you have.';
type Template = ExpertisePack['sessionTemplates'][number];
const templateText = (t: Template) => [t.title, t.objective, ...t.stages.flatMap(x => [x.title, ...x.steps])].join(' \n ');
// The templates the shared gate allows for this coach, in roadmap order, before the planner is asked (P147: this is where
// the all-ages rule for an unknown age is pinned, since the planner's own gate would also refuse such a template).
export function trialCandidates(pack: ExpertisePack, opts: Pick<OpportunityOptions, 'ageBand' | 'equipment'> = {}): string[] {
  const stated = opts.equipment?.length ? opts.equipment.map(e => e.trim().toLowerCase()) : null;
  const specific = !pack.physical || (!!opts.ageBand && !!stated);
  const pre = new Set(preGateTemplates(pack).map(t => t.id));
  const bands = [...new Set(pack.sessionTemplates.flatMap(t => t.ageBands))];
  const fits = (t: Template) => {
    if (!pack.physical) return true;
    if (opts.ageBand ? !t.ageBands.includes(opts.ageBand) : !bands.every(b => t.ageBands.includes(b))) return false; // no age: all-ages only (P147)
    if (stated && !t.equipment.every(e => stated.includes(e.trim().toLowerCase()))) return false;
    if (!specific) return pre.has(t.id);
    return gateActivity(pack.code, templateText(t), { youngestAge: BAND_MIN_AGE[opts.ageBand!], equipment: stated! }).allowed;
  };
  const order = [...new Set([...(pack.roadmaps[0]?.weeks ?? []).flatMap(w => w.templateIds), ...pack.sessionTemplates.map(t => t.id)])];
  return order.filter(id => { const t = pack.sessionTemplates.find(x => x.id === id); return !!t && fits(t); });
}
export function trialConcept(pack: ExpertisePack, opts: Pick<OpportunityOptions, 'ageBand' | 'equipment'> = {}): TrialConcept {
  const minutes = pack.physical ? 45 : 30;
  const specific = !pack.physical || (!!opts.ageBand && !!opts.equipment?.length);
  for (const id of trialCandidates(pack, opts)) {
    let plan;
    try { plan = buildPlan({ pack, minutes, templateId: id, ageBand: opts.ageBand, equipment: opts.equipment }); } catch { continue; } // the planner's own gate refused it
    let stages: TrialStage[] = plan.stages.map(x => ({ kind: x.kind, title: x.title, minutes: x.minutes, steps: [...x.steps] }));
    if (!specific) {
      const warm = stages.find(x => x.kind === 'warmup') ?? stages[0];
      stages = [{ ...warm }, { kind: 'observe', title: 'Observe and note', minutes: minutes - warm.minutes, steps: plan.observe.map(o => `Notice ${o}`) }];
    }
    return { available: true, templateId: plan.templateId, title: plan.title, objective: plan.objective, minutes, stages, specific, safetyNote: pack.physical ? SAFETY_NOTE : null };
  }
  return { available: false, reason: NO_SAFE_TRIAL };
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
  for (const t of o.short) { const w = weeksIn(t); add('short', t, w ? `${w}-week programme` : 'Short programme', `${base}.`, true, w ? [`${w}-week`] : []); } // 6.04
  const trial = trialConcept(pack, opts);                                                                             // 6.05
  if (trial.available) add('trial', 'Trial class', `${trial.minutes} minutes · ${trial.stages.map(s => s.title).join(' → ')}`, `${base}; built from your first roadmap session.`, false, [`${trial.minutes} minutes`]);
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
