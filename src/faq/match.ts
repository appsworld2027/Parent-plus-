// 10.05 Intent matcher (pure, on the device, no language model: D-V4P-05). Port of the V4+ prototype Domain.faqFrom matcher:
// whole words after a stop-list; typo tolerance only for words that are not in the vocabulary, 5+ letters, edit distance 1
// (so "change" never reads as "charge"); Hinglish vocabulary; intents checked in a fixed priority order.
import type { Intent } from './types';

const STOP = new Set(['what', 'whats', 'is', 'your', 'there', 'the', 'a', 'an', 'do', 'does', 'you', 'are', 'of', 'for', 'my', 'can', 'how', 'kya', 'hai', 'ka', 'ki', 'ke', 'me', 'i', 'to',
  'in', 'and', 'will', 'be', 'any', 'please', 'tell', 'about', 'we', 'our', 'it', 'this', 'that', 'who', 'which', 'with', 'on', 'at', 'have', 'has', 'get', 'much', 'many', 'koi', 'aap',
  'ap', 'apka', 'apki', 'sir', 'madam', 'ma', 'am', 'hi', 'hello', 'child', 'kid', 'son', 'daughter', 'class', 'classes', 'se', 'rahe', 'raha', 'rahi', 'ho', 'hain']);

const W: Record<Exclude<Intent, 'size'>, string[]> = {
  change: ['change', 'changes', 'shift', 'transfer', 'switch', 'move', 'badal', 'badalna', 'badle', 'reschedule', 'swap'],
  qualification: ['qualification', 'qualifications', 'qualified', 'certificate', 'certificates', 'certification', 'certifications', 'degree', 'trained', 'diploma', 'education', 'educational'],
  experience: ['experience', 'experienced', 'background', 'training', 'anubhav'],
  age: ['age', 'ages', 'aged', 'old', 'older', 'younger', 'young', 'saal', 'umar', 'umr', 'year', 'years', 'yr', 'yrs', 'toddler', 'toddlers', 'teen', 'teens', 'teenagers'],
  duration: ['der', 'duration', 'long', 'minutes', 'minute', 'mins', 'length', 'hour', 'hours', 'ghante', 'ghanta'],
  safety: ['safe', 'safety', 'injury', 'injuries', 'hurt', 'supervised', 'supervision', 'supervises', 'risk', 'risky', 'danger', 'dangerous', 'accident', 'aid', 'chot', 'surakshit', 'secure', 'precautions'],
  learn: ['learn', 'learns', 'learning', 'sikhenge', 'sikhega', 'sikhayenge', 'sikhate', 'programme', 'program', 'course', 'syllabus', 'topics', 'curriculum', 'explore', 'covered',
    'lesson', 'lessons', 'subject', 'subjects', 'skills', 'activities', 'activity', 'content'],
  mode: ['home', 'ghar', 'visit', 'visits', 'online', 'offline', 'mode', 'zoom', 'video', 'virtual'],
  seats: ['seat', 'seats', 'available', 'availability', 'jagah', 'space', 'full', 'vacancy', 'vacancies', 'khali', 'slot', 'slots', 'opening', 'openings', 'room'],
  where: ['where', 'kahan', 'kaha', 'kidhar', 'venue', 'location', 'located', 'locality', 'area', 'address', 'place', 'city', 'town', 'centre', 'center', 'pata', 'studio', 'based', 'near'],
  time: ['time', 'timing', 'timings', 'when', 'kab', 'schedule', 'timetable', 'days', 'day', 'din', 'batch', 'batches', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday',
    'sunday', 'weekend', 'weekends', 'weekday', 'weekdays', 'morning', 'evening', 'afternoon', 'baje', 'samay'],
  fees: ['fee', 'fees', 'fess', 'fes', 'price', 'pricing', 'cost', 'charges', 'charge', 'paise', 'paisa', 'rupees', 'monthly', 'month', 'kitni', 'pay', 'payment', 'rate', 'rates', 'amount',
    'kharcha', 'expensive', 'affordable', 'tuition'],
  contact: ['phone', 'number', 'contact', 'call', 'whatsapp', 'mobile', 'email', 'mail', 'reach', 'message', 'touch', 'baat', 'talk', 'speak', 'connect'],
  bring: ['bring', 'laana', 'lana', 'lao', 'laaye', 'material', 'materials', 'need', 'needed', 'carry', 'supplies', 'equipment', 'kit', 'things', 'saman', 'samaan', 'required',
    'requirements', 'buy', 'stationery'],
  join: ['trial', 'demo', 'try', 'join', 'joining', 'admission', 'admit', 'enrol', 'enroll', 'enrolment', 'enrollment', 'register', 'registration', 'sign', 'start', 'started', 'dakhila',
    'apply', 'interested', 'book'],
};
const OFFTOPIC = ['park', 'parking', 'car', 'transport', 'bus', 'van', 'pickup', 'uniform', 'refund', 'lunch', 'food', 'snacks'];
const SIZE_NOUNS = ['bachche', 'bacche', 'students', 'kids', 'children', 'learners'];
// Known words are never typo-matched (so "charge" stays "charge"); unknown 5+ letter words may be one edit from a vocabulary word.
const VOCAB = new Set([...Object.values(W).flat(), ...OFFTOPIC, ...SIZE_NOUNS, 'kaise', 'kaisa', 'lena', 'sakte', 'sakta', 'skte', 'kitne', 'kitna', 'teach', 'teaches', 'taught',
  'watch', 'match', 'catch', 'discount', 'discounts', 'offer', 'holiday', 'holidays', 'changing', 'strength', 'group', 'size']);

export function lev(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

// Questions are cut to QUESTION_MAX characters before matching, so a pasted essay costs bounded time (QA #461).
export const QUESTION_MAX = 300;
export function matchIntent(question: string): Intent | null {
  const raw = ' ' + String(question ?? '').slice(0, QUESTION_MAX).toLowerCase().replace(/[^a-z0-9ऀ-ॿ]+/g, ' ') + ' ';
  const toks = raw.trim().split(' ').filter(x => x && !STOP.has(x));
  if (!toks.length) return null;
  const has = (ws: string[]) => ws.some(w => toks.some(x => x === w || (!VOCAB.has(x) && x.length >= 5 && w.length >= 5 && lev(x, w) <= 1)));
  if (has(OFFTOPIC) || /\b(how old|age of|umar)\b.*\b(coach|teacher|you|sir|madam|maam|aap)\b|\byour age\b|\bcoach s age\b/.test(raw)) return null;
  if (has(W.change) && (!has(W.fees) || has(['batch', 'batches', 'timing', 'timings', 'slot', 'slots']))) return 'change';
  if (has(W.qualification)) return 'qualification';
  if (has(W.experience) || (has(['saal', 'years', 'year']) && /\b(se|since|teaching|taught|padh\w*|sikha\w*)\b/.test(raw))
    || /\bhow long\b.*\b(teach\w*|taught|coach\w*)\b|\bsince when\b|\bteaching since\b|\bkab se\b.*\b(padh|sikha)\w*/.test(raw)) return 'experience';
  if ((has(W.age) || /\b\d+\s*(year|years|yr|yrs|saal)\b/.test(raw)) && !has(['fee', 'fees'])) return 'age';
  if (has(W.duration)) return 'duration';
  if (has(W.safety)) return 'safety';
  if (/\b(kitne|how many|number of)\b.*\b(bachche|bacche|students|kids|children|learners)\b|\b(batch|group|class) size\b|\bsize of\b|\bstrength\b|\b(students|kids|children|learners) per\b/.test(raw)) return 'size';
  if (has(W.learn) || /\b(what|kya)\b.*\b(teach|teaches|taught|padhate|padhaoge|padhayenge)\b/.test(raw)) return 'learn';
  if (has(W.mode)) return 'mode';
  if (has(W.seats)) return 'seats';
  if (has(W.where)) return 'where';
  if (has(W.time)) return 'time';
  if (has(W.fees)) return 'fees';
  if (has(W.contact)) return 'contact';
  if (has(W.bring)) return 'bring';
  if (has(W.join)) return 'join';
  return null;
}

// Words that change nothing about what is asked when a fact answers it (QA-DEF-13610).
const PLAIN = new Set(('start starts begin begins end ends finish open held happen happens run runs conduct conducted take takes taken given offer offered teach teaches come coming go going exactly exact current know share details detail info information want ' +
  'chalti chalta hota hoti hote hoga lagti lagega kaunsa kaunsi kya kitna kitne suitable right minimum maximum min max group groups kids children students learners each per one single okay ok allowed eligible join admission old over under above below from till until or not also usually regular first ' +
  'tak ko pe par kis ek aa aate aake aana kitni kitne honi hona chahiye sakta sakti sakte bachcha bachche bachchi bache lagte lagta lagti lagegi lagenge padega padta padhate milegi milega milti batao bataiye wala wali karna kare ' +
  'limit requirement criteria range bracket structure need needs too by olds part town cover left more already batch batches possible only option available anything something list their own last lesson lessons total person homes coaching teaching free early late latest earliest ' +
  'am pm session sessions monthly weekly should could would must may she he they them her his him us s d t m re ll so if then else thing things').split(' '));
/** What the question speaks of beside this intent: "is the studio clean?" is about more than the place. `facts`: words of the coach's own answer, which do not count. */
export function besides(question: string, intent: Exclude<Intent, 'size'>, facts = ''): string[] {
  const words = (s: string) => s.slice(0, QUESTION_MAX).toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/g, ' ').trim().split(' ').filter(Boolean), own = new Set([...words(facts), ...W[intent]]);
  return words(question).filter(x => !STOP.has(x) && !PLAIN.has(x) && !/^\d+(am|pm|yrs?|th)?$/.test(x) && !own.has(x) && !(!VOCAB.has(x) && x.length >= 5 && W[intent].some(w => w.length >= 5 && lev(x, w) <= 1)));
}
