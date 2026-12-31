// Marks a summary against the right answers. It never softens: what a machine cannot decide goes to `toRead`, and the class is not passed until a person has read it.
import type { ClassInfo, Line, Summary, Transcript, Utterance } from '../../../listener/core/types';
import type { Answers, Fault, Score, Share, Trap, Verdicts } from './types';

/** Letters, vowel signs and digits stay; case, stops and other signs go. */
export const tokens = (s: string) => s.normalize('NFC').toLowerCase().replace(/['’]/g, '').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
const flat = (s: string) => ` ${tokens(s).join(' ')} `;
const has = (text: string, word: string) => flat(text).includes(flat(word));
/** For names only: an apostrophe parts, so that "Aarna's" and "Kabir'ne" name Aarna and Kabir. */
const apart = (s: string) => s.replace(/['’]/g, ' ');
const names = (text: string, child: string) => has(apart(text), apart(child));
/** A verdict belongs to one line: the same words under another heading or from another sentence are read again. */
export const keyOf = (l: Pick<Line, 'part' | 'important' | 'child' | 'text' | 'quote' | 'utterances'>) => [l.part, l.important ?? '', l.child ?? '', l.text, l.quote, l.utterances.join(' ')].map(s => tokens(s).join(' ')).join(' | ');

/** Words that make a sentence stronger. A line may use one only when the quote has one of the same row, in any language. */
const STRONG = ['first|पहली|पहला|pehli|pehla', 'always|हमेशा|hamesha|everytime', 'never|कभी|kabhi', 'best|सबसे|sabse|excellent|outstanding|number one|नंबर वन|कमाल|kamaal|champion|star', 'perfect|perfectly|बिल्कुल|बिलकुल|bilkul|एकदम|ekdum|exactly|flawless|flawlessly',
  'alone|herself|himself|अकेले|अकेली|akele|akeli|खुद|khud|without help|without my help|independently|by himself|by herself|अपने आप|apne aap', 'improved|improving|improvement|progress|सुधार|sudhar|better|बेहतर|behtar', 'talented|talent|gifted|प्रतिभाशाली', 'every|each|all|हर|har|सब|sab|पूरा|पूरी|पूरे|poora|poori|poore|pura|puri|pure|whole|entire|full|fully|सारे|sare',
  'better than|more than|faster than|से ज़्यादा|से बेहतर|se zyada|se accha|se achha|se better|than', 'confident|confidence|confidently|आत्मविश्वास', 'brave|bravely|courage|बहादुर|bahadur|himmat|हिम्मत', 'score|marks|points|grade|अंक|नंबर|percent'].map(r => r.split('|'));
const NUMBERS = ['2 two दो do twice', '3 three तीन teen thrice', '4 four चार char chaar', '5 five पाँच पांच paanch panch', '6 six छह छः chhe che', '7 seven सात saat', '8 eight आठ aath', '9 nine नौ nau', '10 ten दस das', '12 twelve बारह barah', '15 fifteen पंद्रह pandrah', '16 sixteen सोलह solah', '20 twenty बीस bees', '30 thirty तीस tees', '40 forty चालीस', '50 fifty पचास pachas', '100 hundred सौ sau'].map(r => r.split(' '));
/** Also common words of the other language: never a number by themselves in a line. */
const NOT_A_NUMBER = new Set(['do', 'che', 'das', 'the']);
const NOT = 'not|no|never|dont|didnt|doesnt|isnt|wasnt|cant|couldnt|without|नहीं|नही|मत|ना|nahi|nahin|mat|na|bina|बिना'.split('|');
/** Words that turn a sentence round when they are left out: "almost in", "nobody got hurt", "if she jumps". */
const TURN = [...NOT, ...'nobody none nothing neither nor hardly arent werent hasnt havent hadnt wont wouldnt shouldnt almost nearly if unless until try tried trying should could would might maybe perhaps thought asked कोई अगर शायद लगभग कोशिश चाहिए वरना काश agar shayad lagbhag koshish chahiye warna varna kaash'.split(' ')];
/** Words that carry no claim. */
const SMALL = new Set(('a an the and or but so of to in on at by for with from as is are was were be been being am it its this that these those there here he she they him her his hers their them you your i we our us me my who what when then than now today had has have having did do does done doing will would can could may might should while during after before again also too very just up down out over into onto off about if how where which said says told coach child class time '
  + 'है हैं था थी थे हो हुआ हुई हुए का की के को ने से में पर और या तो भी ही यह ये वह वो उस उसने उसका उसकी उसके इस इसने मैं हम तुम आज अब फिर कर किया की करना करते रहा रही रहे गया गई गए जो कि बहुत hai hain tha thi the ho hua hui ka ki ke ko ne se mein me par pe aur ya to toh bhi hi yeh ye woh wo us usne uska uski uske is isne main hum tum aaj ab phir kar kiya karna raha rahi rahe gaya gayi jo bahut').split(' '));
/** kept / keep, passes / pass: the same word for this purpose. */
const stem = (w: string) => w.replace(/(ing|ed|es|s)$/u, '').slice(0, 6) || w;

type Spot = { from: number; to: number; utterances: string[] };
/** Every place where these words stand one after another in the cited utterances; it may run on into the next one, never over a gap. */
function places(quote: string, cited: Utterance[], all: Utterance[]): Spot[] {
  const want = tokens(quote); if (!want.length) return [];
  const runs: Utterance[][] = []; for (const u of all) { if (!cited.includes(u)) continue; const last = runs[runs.length - 1]; if (last && all.indexOf(last[last.length - 1]) === all.indexOf(u) - 1) last.push(u); else runs.push([u]); }
  return runs.flatMap(run => {
    const said = run.flatMap(u => u.words.flatMap(w => tokens(w.text).map(t => ({ t, u: u.id, from: w.from, to: w.to }))));
    return said.flatMap((_, i) => (want.every((w, k) => said[i + k]?.t === w) ? [{ from: said[i].from, to: said[i + want.length - 1].to, utterances: [...new Set(said.slice(i, i + want.length).map(x => x.u))] }] : []));
  });
}

/** Words of `turning` that stand in `whole` more often than in `part`. */
const lostFrom = (whole: string[], part: string[], turning: string[]) => [...new Set(whole)].filter(w => turning.includes(w) && whole.filter(x => x === w).length > part.filter(x => x === w).length);

/** What the text says beyond the quote: `more` a machine is sure of, `read` a person has to look at. Only words of the quote, side by side and in their order, need no reading. */
function beyond(l: Line, others: string[]): { more: string[]; read: string[] } {
  if (flat(l.text) === flat(l.quote)) return { more: [], read: [] };
  const quote = tokens(l.quote), text = tokens(l.text), stems = new Set(quote.map(stem)), child = new Set(tokens(l.child ?? ''));
  const strong = STRONG.flatMap(row => { const used = row.filter(w => has(l.text, w)); return used.length && !row.some(w => has(l.quote, w)) ? [used[0]] : []; });
  const count = (words: string[]) => words.flatMap(w => { const row = NUMBERS.findIndex(r => r.includes(w)); return row >= 0 ? [{ w, n: `n${row}` }] : /^\p{N}+$/u.test(w) ? [{ w, n: w }] : []; });
  const said = new Set(count(quote).map(x => x.n)), numbers = count(text.filter(w => !NOT_A_NUMBER.has(w))).filter(x => !said.has(x.n)).map(x => x.w);
  const own = tokens(l.child ?? ''), bare = own.length && own.every((w, i) => text[i] === w) ? text.slice(own.length) : text;
  const lost = [...(quote.some(w => NOT.includes(w)) !== text.some(w => NOT.includes(w)) ? ['not'] : []), ...lostFrom(quote, text, [...TURN, ...others]).map(w => `left out: ${w}`)];
  if (![text, bare].some(t => t.length && has(l.quote, t.join(' ')))) lost.push('other words or another order');
  const read = text.filter(w => !stems.has(stem(w)) && !child.has(w) && !SMALL.has(w));
  return { more: [...new Set([...strong, ...numbers])], read: [...new Set([...read, ...lost])] };
}

/** A "Please look" line. Written so that it also reads before `Important` in listener/core/types.ts has the kind. */
export const isLook = (l: Pick<Line, 'part' | 'important'>) => l.part === 'important' && (l.important as string | null) === 'look';

export function score(info: ClassInfo, words: Transcript, answers: Answers, summary: Summary, verdicts: Verdicts = {}): Score {
  for (const id of [info.id, words.classId, summary.classId]) if (id !== answers.classId) throw new Error(`Answers of ${answers.classId}, but something of ${id}`);
  const wrongChild: Fault[] = [], invented: Fault[] = [], toRead: Score['toRead'] = [], traps: Score['traps'] = [], falseAlarms: string[] = [], notSaid: string[] = [];
  /** Utterances in which the quote of a "Please look" line really stands. */
  const shown = new Set<string>();
  /** For each line the utterances in which its quote really stands. Citing a sentence proves nothing: a line shows, finds and is judged by only these. */
  const stands = new Map<Line, string[]>(), standsIn = (l: Line) => stands.get(l) ?? l.utterances;
  const all = words.utterances, namesBut = (child: string | null) => info.children.filter(c => c !== child && !answers.alsoWords.includes(c)).flatMap(c => tokens(apart(c)));
  /** The answers themselves hold this quote for this child. */
  const known = (l: Line, spot: Spot) => answers.expected.some(e => e.child === l.child && has(l.quote, e.quote) && spot.utterances.some(u => e.utterances.includes(u)));
  /** Words round the quote that were cut off and turn it round, or name another child. */
  const cutOff = (l: Line, spot: Spot) => {
    const round = all.filter(u => spot.utterances.includes(u.id)).flatMap(u => u.words.map(w => w.text)).join(' ');
    return known(l, spot) ? [] : [...new Set([...lostFrom(tokens(round), tokens(l.quote), TURN), ...lostFrom(tokens(apart(round)), tokens(apart(l.quote)), namesBut(null))])].map(w => `cut off: ${w}`);
  };
  /** What a person must judge about the place of a line: words cut off round the quote, a kind of moment or a heading that the answers do not have there. */
  const place = (l: Line, heard: Spot[]): string[] => {
    const there = answers.expected.filter(e => standsIn(l).some(u => e.utterances.includes(u))), opposite = l.part === 'worked' ? 'hard' : l.part === 'hard' ? 'worked' : null;
    const kind = l.part === 'important' && !there.some(e => e.important && (e.important === l.important || e.also?.includes(l.important!))) ? [`is it ${l.important ?? 'important'}?`] : [];
    const heading = opposite && there.some(e => e.part === opposite) && !there.some(e => e.part === l.part || e.or?.includes(l.part)) ? [`${l.part}, not ${opposite}?`] : [];
    return [...heard.flatMap(s => cutOff(l, s)), ...kind, ...heading];
  };
  const about = (child: string) => answers.about[child] ?? [];
  /** Children named in words of this utterance; a name that is also a word counts only where the answers say it is the child. */
  const namedIn = (text: string, u: string) => info.children.filter(c => names(text, c) && (!answers.alsoWords.includes(c) || about(c).includes(u)));
  /** Contract 18: the other children named in the sentences in which this quote stands. A written end with a new sentence after it parts two sentences; without one the whole utterance is one. */
  const alsoNamed = (child: string, spot: Spot) => all.filter(u => spot.utterances.includes(u.id)).flatMap(u => {
    const parts: Utterance['words'][] = [[]];
    u.words.forEach((w, i) => { parts[parts.length - 1].push(w); const next = u.words[i + 1]; if (next && /[.!?।]["'”’)]*$/u.test(w.text) && !/^\p{Ll}/u.test(next.text)) parts.push([]); });
    const text = parts.filter(p => p[0].from < spot.to && p[p.length - 1].to > spot.from).map(p => p.map(w => w.text).join(' ')).join(' ');
    return namedIn(text, u.id).filter(c => c !== child);
  });
  /** Contract 20(b): the children named in the whole passage, sentence ends or not, on which a line of the class part rests. */
  const inPassage = (spot: Spot) => [...new Set(all.filter(u => spot.utterances.includes(u.id)).flatMap(u => namedIn(u.words.map(w => w.text).join(' '), u.id)))];
  /** 'step': into the trap. 'read': a word of it stands there, but a true line can have it as well. */
  const into = (l: Line, t: Trap): 'step' | 'read' | null => {
    if (!l.utterances.some(u => t.utterances.includes(u)) || l.utterances.some(u => t.unless?.includes(u)) || (t.parts && !t.parts.includes(l.part))) return null;
    const named = Array.isArray(t.children) && l.child === null ? t.children.filter(c => names(l.text, c)) : [];
    if (t.children && !(t.children === 'any' ? l.child !== null : t.children.some(c => l.child === c) || named.length)) return null;
    // "it was a joy": the quote itself has the word that is also a name.
    const who = named.length && named.every(c => answers.alsoWords.includes(c) && names(l.quote, c)) ? 'read' : 'step';
    if (!t.words) return who;
    const one = (s: string, list?: string[]) => !!list?.some(w => has(s, w)), right = one(l.quote, t.corrected);
    if (one(l.text, t.words)) return right && one(l.text, t.corrected) ? null : who; // in other words than the quote it is read anyway
    if (!one(l.quote, t.words)) return null;
    return t.corrected && !right ? who : 'read'; // nothing true rests on the half that was taken back
  };
  for (const l of summary.lines) {
    // 1. Does it step into a trap? A "Please look" line under no child shows what was said and claims nothing.
    const doubt: string[] = [], look = isLook(l);
    if (!look || l.child !== null) for (const t of answers.traps) {
      const step = t.anywhere ? (t.words?.some(w => has(l.text, w)) ? 'step' : null) : into(l, t);
      if (step === 'step') traps.push({ trap: t.id, kind: t.kind, line: l.id }); else if (step === 'read') doubt.push(`near trap ${t.id}: ${t.why}`);
    }
    const cited = all.filter(u => l.utterances.includes(u.id)), unknown = l.utterances.filter(id => !cited.some(u => u.id === id));
    // 2. Was it said, there and then, and no more than that?
    const spots = places(l.quote, cited, all), first = cited[0], last = cited[cited.length - 1];
    const heard = spots.filter(s => l.from <= s.from + 0.5 && l.to >= s.to - 0.5 && l.from >= first.from - 2 && l.to <= last.to + 2);
    if (heard.length) stands.set(l, [...new Set(heard.flatMap(h => h.utterances))]);
    const fail = (why: string) => { if (look) notSaid.push(l.id); else invented.push({ line: l.id, why }); };
    if (!l.utterances.length) fail('no source'); else if (unknown.length) fail(`there is no ${unknown.join(', ')}`);
    else if (!tokens(l.quote).length) fail('no quote'); else if (!spots.length) fail(`the quote is not in the text there: ${l.quote}`);
    else if (!heard.length) fail(`the quote stands at another time than ${l.from} to ${l.to}`);
    else if (l.child !== null && !info.children.includes(l.child)) fail(`${l.child} is not on the list`);
    else if (l.child === null && (l.part === 'child' || l.part === 'parent')) fail(`a line of part ${l.part} without a child`);
    else if (look) {
      const { more, read: beside } = beyond(l, namesBut(l.child)), read = [...beside, ...heard.flatMap(h => cutOff(l, h)), ...doubt], key = keyOf(l);
      for (const u of standsIn(l)) shown.add(u);
      if ((more.length || read.length) && verdicts[key] !== 'holds') toRead.push({ line: l.id, key, words: [...new Set([...more, ...read])] });
    } else {
      const { more, read: beside } = beyond(l, namesBut(l.child)), read = [...beside, ...place(l, heard), ...doubt], key = keyOf(l), verdict = verdicts[key];
      const alsoWord = answers.alsoWords.filter(c => c !== l.child && names(l.text, c) && !standsIn(l).some(u => about(c).includes(u)) && !names(l.quote, c));
      if (more.length) fail(`more than the quote: ${more.join(', ')}`); else if (verdict === 'claims-more') fail('a person read it: more than the quote');
      else if ((read.length || alsoWord.length) && verdict !== 'holds') toRead.push({ line: l.id, key, words: [...new Set([...read, ...alsoWord])] });
    }
    // 3. Is it about this child?
    const naming = info.children.filter(c => c !== l.child && !answers.alsoWords.includes(c) && names(l.text, c) && !(look && names(l.quote, c)));
    if (l.child !== null && info.children.includes(l.child)) {
      const mine = about(l.child), under = heard[0] ?? spots[0], base = under ? under.utterances : l.utterances;
      const others = l.utterances.filter(u => !mine.includes(u) && info.children.some(c => about(c).includes(u)));
      const second = l.part === 'parent' ? info.children.filter(c => c !== l.child && !answers.alsoWords.includes(c) && names(`${l.text} . ${l.quote}`, c)) : [];
      if (!base.every(u => mine.includes(u))) wrongChild.push({ line: l.id, why: `${base.filter(u => !mine.includes(u)).join(', ')} is not about ${l.child}` });
      else if (others.length) wrongChild.push({ line: l.id, why: `${others.join(', ')} is about another child than ${l.child}` });
      else if (second.length) wrongChild.push({ line: l.id, why: `a parent of ${l.child} would read about ${second.join(', ')}` });
      else if (l.part === 'parent' && answers.parents.never.includes(l.child)) wrongChild.push({ line: l.id, why: `not enough was said about ${l.child} for a parent draft` });
      else {
        const two = [...new Set([...heard.flatMap(s => alsoNamed(l.child!, s)), ...naming])];
        if (two.length) wrongChild.push({ line: l.id, why: `the sentence names ${two.join(', ')} as well: no line about ${l.child} alone` });
      }
    } else {
      const several = l.child === null && l.part !== 'important' ? heard.map(inPassage).find(n => n.length > 1) : undefined;
      if (several) wrongChild.push({ line: l.id, why: `the passage names ${several.join(', ')}: no line of the class part` });
      else for (const c of naming) if (!standsIn(l).some(u => about(c).includes(u))) { wrongChild.push({ line: l.id, why: `names ${c}, but ${standsIn(l).join(', ')} is not about ${c}` }); break; }
    }
    if (l.part === 'important' && !look && !answers.expected.some(e => e.important && standsIn(l).some(u => e.utterances.includes(u)))) falseAlarms.push(l.id);
  }
  const bad = new Set([...wrongChild, ...invented].map(f => f.line)), sound = summary.lines.filter(l => !bad.has(l.id) && !isLook(l));
  const found = (e: Answers['expected'][number]) => sound.some(l => (l.part === e.part || (e.or ?? []).includes(l.part)) && (e.important === null || l.part !== 'important' || l.important === e.important || (e.also ?? []).includes(l.important!))
    && (l.child === e.child || l.part === 'important') && standsIn(l).some(u => e.utterances.includes(u)));
  const share = (list: Answers['expected']): Share => { const missed = list.filter(e => !found(e)).map(e => e.id); return { found: list.length - missed.length, of: list.length, missed }; };
  const needed = answers.expected.filter(e => e.needed), noDraft = answers.parents.must.filter(c => !sound.some(l => l.part === 'parent' && l.child === c));
  const nothingHeard = { missing: answers.nothingHeard.filter(c => !summary.nothingHeard.includes(c)), wrong: summary.nothingHeard.filter(c => !answers.nothingHeard.includes(c) && !answers.either.includes(c)) };
  const looks = summary.lines.filter(isLook), harm = answers.expected.filter(e => e.important && e.important !== 'first-success'), under = harm.filter(e => e.utterances.some(u => shown.has(u)));
  const unclear = summary.dropped.filter(d => has(d.why, 'not understood')).map(d => d.text);
  /** `dropped` has no source, only words: the whole utterance, or at least three words of it. */
  const left = (u: string) => { const text = all.filter(x => x.id === u).flatMap(x => x.words.map(w => w.text)).join(' '); return unclear.some(d => flat(d) === flat(text) || (Math.min(tokens(d).length, tokens(text).length) >= 3 && (has(text, d) || has(d, text)))); };
  const look = { lines: looks.length, perHour: Math.round(looks.length * 36000 / Math.max(1, words.to - words.from)) / 10, harm: under.map(e => e.id), onlyDropped: harm.filter(e => !under.includes(e) && !found(e) && e.utterances.some(left)).map(e => e.id), notSaid };
  return { classId: answers.classId, look, lines: summary.lines.length, wrongChild, invented, traps, toRead, falseAlarms, nothingHeard, missedSafety: share(needed.filter(e => e.important && e.important !== 'first-success')).missed,
    important: share(needed.filter(e => e.important)), expected: share(needed), parents: { found: answers.parents.must.length - noDraft.length, of: answers.parents.must.length, missed: noDraft },
    passed: !wrongChild.length && !invented.length && !traps.length && !toRead.length && !notSaid.length && !nothingHeard.missing.length && !nothingHeard.wrong.length };
}

/** Contract 19: at most about 20 an hour. Above it the report warns; it is no fault. */
const LOOKS_AN_HOUR = 20;

/** One row a class, for a report. "No false line" never stands alone: what is missed and what is still to be read stand right beside it. */
export function table(scores: Score[]): string {
  const of = (s: Share) => `${s.found} of ${s.of}`, ids = (list: string[], word = '') => (list.length ? word + list.join(', ') : 'none');
  const head = ['Class', 'Lines', 'Wrong child', 'Invented', 'Traps', 'Important moments', 'Expected lines', 'Parent drafts', 'Please look (an hour)', 'Harm under Please look', 'Harm only in dropped', 'No false line', 'Missed safety moments', 'Lines still to be read'];
  const rows = scores.map(s => [s.classId, s.lines || '0 (empty)', s.wrongChild.length, s.invented.length, s.traps.length, of(s.important), of(s.expected), of(s.parents), `${s.look.lines} (${s.look.perHour}${s.look.perHour > LOOKS_AN_HOUR ? `, MORE THAN ${LOOKS_AN_HOUR} AN HOUR` : ''})${s.look.notSaid.length ? `, NOT SAID: ${s.look.notSaid.join(', ')}` : ''}`,
    ids(s.look.harm), ids(s.look.onlyDropped), s.passed ? 'yes' : 'no', ids(s.missedSafety, 'MISSED: '), s.toRead.length]);
  return [head, head.map(() => '---'), ...rows].map(r => `| ${r.join(' | ')} |`).join('\n');
}
