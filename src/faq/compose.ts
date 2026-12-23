// 10.06 Answer composer and 10.07 missing information. Pure templates filled ONLY from the published facts it is given
// (MODULE-CONTRACTS 5.2): no draft, no live profile, no invented value. Contact always routes to the in-app "Express interest".
// Defence in depth (QA #461 H1): every fact is re-checked with THE shared public-text validator (checkPublicText, src/coachpage/index.ts)
// before it is said; a fact that trips it is treated as missing, whatever path built the facts. Child names need the roster, which
// a guest does not have: the server validator removed them from the published snapshot already (W3.0 publish and roster re-check).
import { checkPublicText } from '../coachpage';
import { exact, shipped, type Words } from '../library';
import { matchIntent } from './match';
import { EDITABLE_INTENTS, type EditableIntent, type FaqAnswer, type FaqChip, type FaqFacts, type Intent, type SharedPageRow } from './types';

export const UNKNOWN_TEXT = 'I don’t have that information – ask the coach using “Ask the coach” below.';
export const NOT_PUBLISHED_TEXT = 'This page is not published right now. Please check again later.';
export const CLASS_MINUTES = { min: 5, max: 300 } as const;
// 10.04: when, fees, what is taught, age, seats, how to join (D-V4P-L8-01).
export const DEFAULT_CHIPS: readonly FaqChip[] = [
  { intent: 'time', label: 'When are the classes?' }, { intent: 'fees', label: 'What are the fees?' }, { intent: 'learn', label: 'What will my child learn?' },
  { intent: 'age', label: 'What age group?' }, { intent: 'seats', label: 'Seats available?' }, { intent: 'join', label: 'How do I join?' },
];

// A published text fact, trimmed, or '' when blank or when it fails the public-text validator.
export const safeFact = (s: string | undefined | null) => { const t = typeof s === 'string' ? s.trim() : ''; return t && !checkPublicText(t, []) ? t : ''; };
const facts = (a: string[] | undefined) => (a ?? []).map(safeFact).filter(Boolean);
const list = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const custom = (f: FaqFacts, k: EditableIntent) => safeFact(f.answers?.[k]);
const ok = (text: string): FaqAnswer => ({ text, missing: false });
const minutes = (m: number | null | undefined) => (typeof m === 'number' && Number.isInteger(m) && m >= CLASS_MINUTES.min && m <= CLASS_MINUTES.max ? m : 0);

/** `t`: the parent page's own words. The answers that page repeats are the library's; it says the rest in lines of its own, so those stay here. */
export function answer(intent: Intent | null, f: FaqFacts, t: Words = shipped): FaqAnswer {
  if (!f.published) return { text: NOT_PUBLISHED_TEXT, missing: true };
  const name = safeFact(f.coachName), coach = name || t('par_faq.the-coach'), nm = name || 'The coach', nmMid = name || 'the coach';
  const miss = (what: string): FaqAnswer => ({ text: `${nm} hasn’t added ${what} yet. You can ask ${nmMid} using “Ask the coach”.`, route: 'askCoach', missing: true });
  const interest = (text: string): FaqAnswer => ({ text, route: 'expressInterest', missing: false });
  const area = safeFact(f.area), mode = safeFact(f.mode), seats = safeFact(f.seats), exp = safeFact(f.experience), quals = safeFact(f.qualifications);
  switch (intent) {
    case 'time': { const times = facts(f.times), days = facts(f.days);
      return times.length ? ok(`${days.length ? `Days: ${days.join(', ')}. ` : ''}Times: ${times.join(', ')}.`) : miss('class timings'); }
    case 'fees': { const c = custom(f, 'fees'), n = safeFact(f.feeNote); return c ? ok(c) : n ? ok(exact(t, 'par_faq.fee-is', { fee: n })) : miss('fees'); }
    case 'learn': { const l = safeFact(f.learn), th = facts(f.themes), subs = facts(f.subjects);
      return l ? ok(`${subs.length ? list(subs) + ': ' : ''}${l}${th.length ? ` This month: ${th.join(', ')}.` : ''}`) : miss('what learners explore'); }
    case 'age': { const a = safeFact(f.ageGroup); return a ? ok(`Age group: ${a}.`) : miss('an age group'); }
    case 'seats': { const c = custom(f, 'seats'); return c ? ok(c) : seats ? ok(exact(t, 'par_faq.coach-says', { coach, seats })) : miss('seat information'); }
    case 'size': return seats ? ok(exact(t, 'par_faq.coach-says-no-batch-size', { coach, seats })) : miss('batch size or seats');
    case 'where': return area ? ok(`Area: ${area}.${mode ? ` Mode: ${mode}.` : ''}`) : miss('a teaching area');
    case 'mode': return mode ? ok(exact(t, 'par_faq.mode-is', { mode })) : miss('a teaching mode');
    case 'bring': { const c = custom(f, 'bring'), b = safeFact(f.bring); return c ? ok(c) : b ? ok(b) : miss('what to bring'); }
    case 'duration': { const m = minutes(f.durationMinutes); return m ? ok(t('par_faq.class-is-minutes', { minutes: m })) : miss('a class length'); }
    case 'experience': return exp ? ok(exact(t, 'par_faq.experience-is', { experience: exp })) : miss('experience');
    case 'qualification': return quals ? ok(exact(t, 'par_faq.qualifications-are', { qualifications: quals }))
      : { text: `${nm} hasn’t listed qualifications.${exp ? ` Experience: ${exp}.` : ''} You can ask ${nmMid} using “Ask the coach”.`, route: 'askCoach', missing: true };
    case 'safety': return ok(!f.physical ? `${nm} supervises every class. Ask ${nmMid} about anything your child needs.`
      : !f.safetyPassed ? `Safety rules apply once ${nmMid} sets the group’s age and equipment; until then classes use safe, ground-level activities. Ask ${nmMid} about your child’s needs.`
        : `Activities follow age and equipment safety rules and are supervised by ${nmMid}. Ask ${nmMid} about your child’s needs.`);
    case 'contact': return interest(`Contact ${nmMid} with the “Express interest” button on this page. Your details reach ${nmMid} only.`);
    case 'join': return interest(`Use “Express interest” and mention a trial. ${nm} decides and replies.`);
    case 'change': return interest(`Batch changes are agreed with ${nmMid}. Use “Express interest” and say which batch you prefer.`);
    default: return { text: UNKNOWN_TEXT, route: 'askCoach', missing: true };
  }
}

export const ask = (question: string, f: FaqFacts): FaqAnswer => answer(matchIntent(question), f);

// Facts from the guest RPC rows (whitelisted published fields only): get_shared_coach_page and, optionally, get_shared_coach_faq
// (published custom answers, 10.08). Unknown keys, non-editable intents and fields that fail the validator are dropped; null row = not published.
export function fromSharedPage(row: SharedPageRow, publishedAnswers?: Partial<Record<string, string>> | null): FaqFacts {
  if (!row) return { published: false, coachName: '', subjects: [] };
  const f: FaqFacts = { published: true, coachName: safeFact(row.coach_name), subjects: [safeFact(row.activity)].filter(Boolean) };
  if (safeFact(row.age_group)) f.ageGroup = safeFact(row.age_group);
  if (safeFact(row.area)) f.area = safeFact(row.area);
  if (safeFact(row.price_note)) f.feeNote = safeFact(row.price_note);
  f.answers = {};
  for (const k of EDITABLE_INTENTS) { const v = safeFact(publishedAnswers?.[k]); if (v) f.answers[k] = v; }
  return f;
}
