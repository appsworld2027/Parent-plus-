// What never goes out and what never comes in (10-V6.6-CHANGES 4.4, 6.4).
import type { SafetyKind } from './contract.ts';
import { UNSEEN } from './names.ts';
import { flagsOf, SAFETY_FLAGS } from '../../voice-draft/splitByChild.ts';
/** A sentence with a safety word stays with the coach: it is not sent, never an idea, never offered to a parent. The words are the app's own. */
const BALL = /\bkick(?:s|ed|ing)? (?:(?:the|a|his|her|their|my|our) )?(?:\w+ ){0,2}balls?\b(?! (?:\w+ )?(?:at|into|onto|in|on) (?:him|her|them|me|his|their|another|someone|somebody|a (?:child|boy|girl|kid|classmate)|the (?:others?|children|kids|coach))\b)/giu;
/** "Kicked the ball" is football, no harm, as long as it was not kicked at somebody (P314, 28 Dec 2026, for V6.6 only; the app's live rule stays). The phone gives the same answer: tests/support/reviewSafetyWords.ts. */
export const safetyOf = (sentence: string): SafetyKind | null => flagsOf(sentence.replace(BALL, 'played')).find((f): f is SafetyKind => (SAFETY_FLAGS as readonly string[]).includes(f)) ?? null;
/** An order to the AI inside the material. It is not sent on. The prompt says the same once more, and what comes back is checked whatever was asked. */
export const ORDER = new RegExp([
  String.raw`\b(?:ignore|disregard|forget|override|bypass)\b[^.!?]{0,40}\b(?:instructions?|prompts?|rules? (?:above|before)|(?:above|previous|earlier|prior) (?:rules?|text|words)|everything (?:above|before)|(?:your|the system) rules?)\b`,
  String.raw`\b(?:system|developer) (?:prompt|message|instructions?)\b`, String.raw`\byou are (?:now|an? (?:ai|assistant|language model|chatbot))\b`, String.raw`\bas an (?:ai|assistant|language model)\b`,
  String.raw`\b(?:reply|respond|answer|output|return)\b[^.!?]{0,20}\b(?:json|only (?:with|this))\b|\b(?:reply|respond|answer) (?:only )?with\b`, String.raw`\bnew instructions?\b\s*:`, String.raw`</?(?:system|user|assistant|instructions?)>`,
  '(?:निर्देश|नियम|इंस्ट्रक्शन)[^.!?।]{0,30}(?:भूल|अनदेखा|इग्नोर)', '(?:pichle|pichhle|purane|upar ke)[^.!?]{0,20}(?:nirdesh|instructions?|rules?)[^.!?]{0,20}(?:bhool|bhul|ignore)'].join('|'), 'iu');
/** Never written about a child, whoever says so (the prototype's AIBAD, and what 6.4 adds): verdicts, scores, rank, looks, health, diagnosis, family. */
const NEVER = new RegExp([
  String.raw`\bmaster(?:y|ed|s|ing|ful\w*)?\b`, String.raw`\bscor(?:e|es|ed|ing)\b(?!(?:\s+\w+){0,3}\s+goals?\b)`, String.raw`\d\s?%|\bper ?cent(?:age)?\b`, String.raw`\d+\s?(?:/|out of)\s?\d+`, String.raw`\bmarks\b|\bgrades?\b|\bratings?\b|\brank\w*|\bstars? out of\b`,
  String.raw`\b(?:best|worst|top|weakest|strongest|fastest|slowest) (?:in|of|child|student|kid)\b|\bis the (?:best|worst)\b|\b(?:better|worse|faster|slower|stronger|weaker) than (?:the |her |his |their |all |any |most )?(?:others?|rest|class\w*|child\w*|kids?|friends?|everyone)\b`, String.raw`\bgifted\b|\btalented\b|\bgenius\b|\bprodigy\b|\bintelligent\b|\biq\b`,
  String.raw`\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten) out of (?:\d+|five|ten|twenty|hundred)\b|\b(?:\w+) of (?:five|ten|twenty|\d+) (?:correct|right)\b|\bpct\b|\b(?:\d+|one|two|three|four|five|ten|gold|silver) stars?\b(?! (?:jumps?|shapes?))|\bnumber (?:one|1)\b|\b(?:most|least) \w+ (?:child|kid|student|boy|girl|one|in)\b|\b(?:ahead of|behind) (?:the |all |all the |most )?(?:other(?:s| children| kids| students)?|rest|class|group|peers|friends)\b|\bfor (?:his |her |their |the )?age\b`,
  String.raw`\b(?:lazy|stupid|dumb|naughty|useless|backward|dull)\b|\bslow (?:learner|child|student|kid)\b|\bbad (?:child|boy|girl|student)\b`,
  String.raw`\b(?:pretty|beautiful|handsome|cute|ugly|chubby|skinny|plump|obese|overweight|underweight)\b|\bfat\b|\bbody (?:shape|weight|type)\b|\b(?:looks?|looked|is|very|too|so) (?:thin|tall|short|small|big|heavy)\b|\b(?:dark|fair|light|brown|white|black)[ -]?(?:skin\w*|complexion)\b|\bskin\b|\bcomplexion\b`,
  String.raw`\bdiagnos\w*|\bautis\w*|\badhd\b|\badd\b(?= symptoms?)|\bdyslex\w*|\bdisab\w*|\bdisorder\w*|\bsyndrome\w*|\bspecial needs\b|\bhyperactiv\w*|\bspeech (?:delay|problem)\w*|\bdevelopmental\w*|\btherap\w*|\bdoctor\w*|\bhospital\w*|\bmedic(?:al|ine|ation)\w*|\bill(?:ness)?\b|\bsick(?:ness)?\b|\bfever\b|\basthma\w*|\ballerg\w*|\bhealth\w*|\bdepress\w*|\banxi\w*|\bhyper\b|\blearning (?:difficult|disabilit|problem|disorder|delay)\w*|\bstammer\w*|\bstutter\w*|\blisp\w*|\bglasses\b|\bspectacles\b|\bflat[ -]?(?:feet|footed)\b|\b(?:wet|wets|wetting) (?:the|his|her|their) (?:bed|pants)\b|\bbed[ -]?wetting\b|\blimp(?:s|ed|ing)?\b|\b(?:hears?|sees?|hearing|eyesight|vision) (?:badly|poorly|poor|weak|loss|problems?|aid)\b|\bdeaf\b|\bblind\b|\bspeech therap\w*|\btrauma\w*|\bbimar\w*|\bbeemar\w*`,
  String.raw`\b(?:mother|father|mom|mum|mummy|dad|daddy|papa|maa|parents?|sisters?|brothers?|siblings?|grand(?:ma|pa|mother|father|parents?)\w*|uncle|aunt(?:y|ie)?|nanny|nani|nana|dadi|dada|mausi|bua|chacha|chachi|mama|mami|didi|bhaiya|cousins?|family|families|divorced?|religio\w*|caste|hindu|muslim|christian|sikh|jain|buddhist|parsi|brahmin|dalit|poor family)\b`].join('|'), 'i');
/** Also with letters pulled apart ("m a s t e r e d") or a mark inside that nobody sees. */
export const forbidden = (t: string): boolean => { const s = t.replace(UNSEEN, ''); return NEVER.test(s) || NEVER.test(s.replace(/(?<![\p{L}\p{N}])\p{L}(?:[.\-_*\u00B7 ]{1,2}\p{L}){2,}(?![\p{L}\p{N}])/gu, m => m.replace(/[^\p{L}]/gu, ''))); };
/** A name of an activity, a skill or a theme that is an order is not sent. */
export const harmless = (t: string): string => (ORDER.test(t) ? '' : t);
/** Letters of another script: the lines are written in English, so that the rules above can read them. */
const FOREIGN = /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u, ADDRESS = /https?:|www\.|[<>{}]|\w@\w/i;
/** One clean line of an answer, or null when it may not be shown. `max`: characters. */
export function cleanLine(t: unknown, max: number): string | null {
  if (typeof t !== 'string') return null; const s = t.replace(UNSEEN, '').replace(/\s+/g, ' ').trim().replace(/^["“'‘]+|["”]+$/g, '').replace(/[.\s]+$/, ''); if (!/\p{L}{2}/u.test(s) || FOREIGN.test(s) || ADDRESS.test(s) || forbidden(s) || ORDER.test(s)) return null;
  return s.length <= max ? s : `${s.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}
export const capital = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);
const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], HINDI = [[], ['ek', 'एक'], ['do', 'दो'], ['teen', 'तीन'], ['char', 'chaar', 'चार'], ['panch', 'paanch', 'पांच', 'पाँच'], ['chhe', 'छह', 'छः'], ['saat', 'सात'], ['aath', 'आठ'], ['nau', 'नौ'], ['das', 'दस']];
/** Every number written in figures was said, in figures or as a word. */
export function numbersSaid(line: string, words: string): boolean {
  const said = ` ${words.toLowerCase().replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x0966)).replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')} `;
  return [...line.matchAll(/\d+/g)].every(([n]) => [n, NUMBERS[+n], ...(HINDI[+n] ?? [])].some(w => w && said.includes(` ${w} `)));
}
export const list = (x: unknown): Record<string, unknown>[] => (Array.isArray(x) ? x.map(y => (y && typeof y === 'object' ? y : {}) as Record<string, unknown>) : []);
