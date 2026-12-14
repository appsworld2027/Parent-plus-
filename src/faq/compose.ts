// 10.06 Answer composer and 10.07 missing information. Pure templates filled ONLY from the published facts it is given
// (MODULE-CONTRACTS 5.2): no draft, no live profile, no invented value. Contact always routes to the in-app "Express interest".
import { matchIntent } from './match';
import { EDITABLE_INTENTS, type EditableIntent, type FaqAnswer, type FaqChip, type FaqFacts, type Intent, type SharedPageRow } from './types';

export const UNKNOWN_TEXT = 'I don’t have that information – ask the coach using “Ask the coach” below.';
export const NOT_PUBLISHED_TEXT = 'This page is not published right now. Please check again later.';
// 10.04: when, fees, what is taught, age, seats, how to join (D-V4P-L8-01).
export const DEFAULT_CHIPS: readonly FaqChip[] = [
  { intent: 'time', label: 'When are the classes?' }, { intent: 'fees', label: 'What are the fees?' }, { intent: 'learn', label: 'What will my child learn?' },
  { intent: 'age', label: 'What age group?' }, { intent: 'seats', label: 'Seats available?' }, { intent: 'join', label: 'How do I join?' },
];

const val = (s: string | undefined | null) => (typeof s === 'string' && s.trim() ? s.trim() : '');
const vals = (a: string[] | undefined) => (a ?? []).map(val).filter(Boolean);
const list = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const custom = (f: FaqFacts, k: EditableIntent) => val(f.answers?.[k]);
const ok = (text: string): FaqAnswer => ({ text, missing: false });

export function answer(intent: Intent | null, f: FaqFacts): FaqAnswer {
  if (!f.published) return { text: NOT_PUBLISHED_TEXT, missing: true };
  const nm = val(f.coachName) || 'The coach';
  const miss = (what: string): FaqAnswer => ({ text: `${nm} hasn’t added ${what} yet. You can ask ${nm} using “Ask the coach”.`, route: 'askCoach', missing: true });
  const interest = (text: string): FaqAnswer => ({ text, route: 'expressInterest', missing: false });
  const area = val(f.area), mode = val(f.mode), seats = val(f.seats), exp = val(f.experience), quals = val(f.qualifications);
  switch (intent) {
    case 'time': { const times = vals(f.times), days = vals(f.days);
      return times.length ? ok(`${days.length ? days.join(', ') + ' · ' : ''}${times.join(', ')}.`) : miss('class timings'); }
    case 'fees': { const c = custom(f, 'fees'), n = val(f.feeNote); return c ? ok(c) : n ? ok(`Published fee: ${n}.`) : miss('fees'); }
    case 'learn': { const l = val(f.learn), th = vals(f.themes), subs = vals(f.subjects);
      return l ? ok(`${subs.length ? list(subs) + ': ' : ''}${l}${th.length ? ` This month: ${th.join(', ')}.` : ''}`) : miss('what learners explore'); }
    case 'age': { const a = val(f.ageGroup); return a ? ok(`Age group: ${a}.`) : miss('an age group'); }
    case 'seats': { const c = custom(f, 'seats'); return c ? ok(c) : seats ? ok(`${nm} says: ${seats}.`) : miss('seat information'); }
    case 'size': return seats ? ok(`${nm} says: ${seats}. Batch size isn’t published.`) : miss('batch size or seats');
    case 'where': return area ? ok(`Area: ${area}.${mode ? ` Mode: ${mode}.` : ''}`) : miss('a teaching area');
    case 'mode': return mode ? ok(`Teaching mode: ${mode}.`) : miss('a teaching mode');
    case 'bring': { const c = custom(f, 'bring'), b = val(f.bring); return c ? ok(c) : b ? ok(b) : miss('what to bring'); }
    case 'duration': return f.durationMinutes && f.durationMinutes > 0 ? ok(`Each class is ${f.durationMinutes} minutes.`) : miss('a class length');
    case 'experience': return exp ? ok(`Experience: ${exp}.`) : miss('experience');
    case 'qualification': return quals ? ok(`Qualifications: ${quals}.`)
      : { text: `${nm} hasn’t listed qualifications.${exp ? ` Experience: ${exp}.` : ''} You can ask ${nm} using “Ask the coach”.`, route: 'askCoach', missing: true };
    case 'safety': return ok(!f.physical ? `${nm} supervises every class. Ask ${nm} about anything your child needs.`
      : !f.safetyPassed ? `Safety rules apply once ${nm} sets the group’s age and equipment; until then classes use safe, ground-level activities. Ask ${nm} about your child’s needs.`
        : `Activities follow age and equipment safety rules and are supervised by ${nm}. Ask ${nm} about your child’s needs.`);
    case 'contact': return interest(`Contact ${nm} with the “Express interest” button on this page. Your details reach ${nm} only.`);
    case 'join': return interest(`Use “Express interest” and mention a trial. ${nm} decides and replies.`);
    case 'change': return interest(`Batch changes are agreed with ${nm}. Use “Express interest” and say which batch you prefer.`);
    default: return { text: UNKNOWN_TEXT, route: 'askCoach', missing: true };
  }
}

export const ask = (question: string, facts: FaqFacts): FaqAnswer => answer(matchIntent(question), facts);

// Facts from the guest RPC rows (whitelisted published fields only): get_shared_coach_page and, optionally, get_shared_coach_faq
// (published custom answers, 10.08). Unknown keys and non-editable intents are ignored; null row = not published.
export function fromSharedPage(row: SharedPageRow, publishedAnswers?: Partial<Record<string, string>> | null): FaqFacts {
  if (!row) return { published: false, coachName: '', subjects: [] };
  const f: FaqFacts = { published: true, coachName: val(row.coach_name), subjects: [val(row.activity)].filter(Boolean) };
  if (val(row.age_group)) f.ageGroup = val(row.age_group);
  if (val(row.area)) f.area = val(row.area);
  if (val(row.price_note)) f.feeNote = val(row.price_note);
  f.answers = {};
  for (const k of EDITABLE_INTENTS) { const v = val(publishedAnswers?.[k]); if (v) f.answers[k] = v; }
  return f;
}
