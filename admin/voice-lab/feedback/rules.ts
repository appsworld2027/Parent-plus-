// "Fixed rules": feedback without an AI. Each sentence is put in a part by plain rules, on this phone; the words stay the speaker's own. The check of an AI's lines looks at these too (docs/product/voice-lab/CONTRACT.md, section 5).
import { checkAnswer, readyFor } from '../../../supabase/functions/_shared/voice-lab/check.ts';
import { type Feedback, type FeedbackInput, type FeedbackProvider, type Part, type Result } from '../../../supabase/functions/_shared/voice-lab/contract.ts';

const word = (list: string) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${list})(?![\\p{L}\\p{M}])`, 'iu');
/** A plan for the next class. */
const PLAN = word('next (?:time|class|lesson|week|session)|tomorrow|agl[iae] (?:baar|bar|class|hafte|week)|kal (?:hum|ham|se)|अगल[ीेा] (?:बार|क्लास|class|हफ़्ते|हफ्ते)|कल (?:हम|से)');
/** The speaker about the own teaching: never for parents. */
const MYSELF = word('I|my|me|myself|maine|mujhe|mujhko|mera|meri|mere|main|मैंने|मुझे|मुझको|मेरा|मेरी|मेरे|मैं');
/** The class as a whole. */
const TOGETHER = word('we|us|our|everyone|everybody|(?:the |all )?(?:children|kids|class|group)|hum|ham|humne|sab|sabne|sabhi|bachche|bachchon|bachhe|bachhon|bache|bachon|हम|हमने|सब|सबने|सभी|बच्चे|बच्चों');
/** What was hard: for the coach alone. */
const HARD = word("not|no|never|too|bored|boring|hard|difficult|tired|noisy|loud|late|problem\\w*|struggl\\w*|confus\\w*|fight\\w*|cr(?:y|ied|ying)|slow|messy|\\w+n['’]t|nahi|nahin|mushkil|shor|der|नहीं|मुश्किल|शोर|देर|बोर|थक\\p{L}*");

const option: FeedbackProvider['option'] = { id: 'fixed-rules', kind: 'feedback', name: 'Fixed rules', place: 'phone', service: null, sound: 'stays', cost: 'Free', limit: 'No limit, works without a connection', maker: '', licence: 'Our own', scoreTrusted: false, live: false };
/** Your own sentences, sorted. Nothing is written new, so nothing can be invented. */
export function sortByRules(input: FeedbackInput): Result<Feedback> {
  const start = Date.now(), ready = readyFor(input.words, input.inputs), open = ready.said.sentences.filter(s => !s.safety && !s.order && s.sent.trim()); if (!open.length) return { ok: false, code: 'NOTHING_TO_SEND', sent: [] };
  type Line = { child?: string; text: string; quote: string }; const none = (): Record<Part, Line[]> => ({ coach: [], parent: [], children: [], next: [], unsure: [] }), check = (raw: Record<Part, Line[]>) => checkAnswer(raw, ready, true)!, out = none();
  for (const s of open) {
    const line = { text: s.sent, quote: s.sent }; if (PLAN.test(s.sent)) { out.next.push(line); continue; }
    const who = s.people.length ? s.people : s.about ? [s.about] : [];
    if (who.length) {
      // Each child by itself, checked at once: is it not clear for one of them, a person looks at the sentence.
      const each = who.map(child => ({ child, ...line })), seen = check({ ...none(), children: each }); if (seen.dropped.some(d => d.why === 'WRONG_CHILD' || d.why === 'UNKNOWN_CHILD')) out.unsure.push(line); else out.children.push(...each);
    } else if (TOGETHER.test(s.sent) && !MYSELF.test(s.sent) && !HARD.test(s.sent)) out.parent.push(line); else out.coach.push(line);
  }
  return { ok: true, engine: option.id, ...check(out), sent: [], ms: Date.now() - start };
}
export const fixedRules: FeedbackProvider = { option, status: async () => ({ state: 'ready', why: '' }), run: async (input, how) => (how.signal.aborted ? { ok: false, code: 'STOPPED' } : sortByRules(input)) };
