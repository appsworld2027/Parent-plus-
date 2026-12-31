// Contract 20: structure instead of wording rules (docs/product/class-listener/CONTRACT.md). Whatever an AI writes, a line about a child is the coach's own words with that child's label and nobody else in them. Everybody here is invented.
import { describe, expect, it } from 'vitest';
import { checkClassLines, CLASS_WHY } from '../../../supabase/functions/_shared/voice-lab/class-check';
import { otherPerson, praiseIn, sentenceAt, wholeParts } from '../../../supabase/functions/_shared/voice-lab/class-who';
import { CLASS_PARTS } from '../../../supabase/functions/_shared/voice-lab/class';
import { ONE_CHILD_PRAISE } from './praises';

const about = { children: ['Child A', 'Child B', 'Child C'], skills: ['Cartwheel', 'Balance Beam', 'Forward Roll'], plan: 'warm up, cartwheel' }, KIDS = ['Child A', 'Child B'];
const ask = (say: string, lines: object[]) => { const kept: { part: string; child: string | null; text: string; quote: string }[] = []; for (let i = 0; i < lines.length; i += 60) kept.push(...checkClassLines(lines.slice(i, i + 60).map(l => ({ n: 1, ...l })), [{ n: 1, text: say }], about)!.lines); return kept; };
/** Every run of words as a quote, up to the limit of 12. */
const quotes = (say: string) => { const w = say.split(' '), out: string[] = []; for (let i = 0; i < w.length; i++) for (let n = 1; n <= 12 && i + n <= w.length; n++) out.push(w.slice(i, i + n).join(' ')); return out; };
const TEXTS = (child: string | null) => child ? [`${child} did very well.`, `${child} did a great cartwheel.`, `${child} is learning to bend the knees.`, `${child} was asked to try again.`] : ['Everybody did very well.', 'Everybody needs more practice.', 'One child kept falling behind.', 'The cartwheel was practised.', 'The class did a great cartwheel.', 'You could practise the cartwheel again.'];
/** All that an AI could answer: each part, each child, each quote, several sentences and the quote itself as a sentence. */
const all = (say: string, parts: readonly string[] = CLASS_PARTS) => quotes(say).flatMap(quote => parts.flatMap(part => (part === 'child' || part === 'parent' ? KIDS : [null, ...KIDS]).flatMap(child => [...TEXTS(child), quote].map(text => ({ part, child, quote, text })))));
const PROOF = (child: string) => new RegExp(`${child}(?![A-Za-z])`);

describe('the failures of the four looks', () => {
  it.each([
    'Child A sit down. The second one did a great cartwheel.', 'Child A sit down, the second one did a great cartwheel', 'Child A baith jao, doosri wali bahut achhi thi', 'Child A baith jao. Doosri wali bahut achhi thi.',
    'achha, Child A bend your knees', 'Child A achhe se karo', 'Child A bend your knees. Good, well done!', 'Good, well done! Child A bend your knees.', 'Child A bend your knees, good, well done', 'अच्छा, Child A घुटने मोड़ो', 'Child A अच्छे से करो',
  ])('no praise for the child: %s', say => { const kept = ask(say, all(say)); expect(kept.filter(l => l.part === 'parent')).toEqual([]); for (const l of kept.filter(x => x.child)) { expect(l.text).toBe(l.quote); expect(l.text).not.toMatch(/great|good|well|second|doosri|achh?[ai]\b|अच्छा/i); } });
  it.each(['great cartwheel Child B, Child A bend your knees', 'Child A try again, Child B very good', 'Child A did a cartwheel. Everybody did the balance beam very well. Child B sit.', 'next week Child A and Child B will do the balance beam'])('several children, no class line: %s', say => expect(ask(say, all(say, ['done', 'worked', 'hard', 'next']).filter(l => l.child === null))).toEqual([]));
  it('the reason is told', () => { const r = checkClassLines([{ part: 'done', child: null, text: 'Everybody needs more practice.', quote: 'Child A try again', n: 1 }], [{ n: 1, text: 'Child A try again, Child B very good' }], about)!; expect(r).toEqual({ lines: [], dropped: [{ text: 'Everybody needs more practice.', why: CLASS_WHY.ONE_CHILD }] }); });
});

describe('a second child cannot hide', () => {
  it.each(['very good Child A and child b', 'very good Child A and Chi\u200Bld B', 'very good Child A and Child\u200B B', 'very good Child A and Child\u2060B', 'very good Child A and Ｃhild B', 'very good Child A and CHILD B', 'very good Child A and Child-B', 'very good Child A and B', 'very good Child A and Child\u034F B', 'very good Child A and Сhild B', 'very good Child A and चाइल्ड बी'])('%j', say => expect(ask(say, all(say))).toEqual([]));
  it.each(['Child A bend your knees vs. Child B very good', 'Child A with Mr. Child B very good', 'Child A at St. Child B very good', 'Child A no. Child B very good', 'Child A take 3. Child B very good', 'Child A and Prof. Child B very good', 'Child A knees... Child B very good', 'Child A knees.Child B very good'])('no sure end: %s', say => { expect(sentenceAt(say, 0, 7)).toBe(say); expect(ask(say, all(say))).toEqual([]); });
  it('a sure end stays one', () => { for (const [say, first] of [['Very good Child B. Child A sit.', 'Very good Child B.'], ['Child A bend your knees! Child B sit.', 'Child A bend your knees!'], ['बहुत अच्छा Child B। Child A बैठो।', 'बहुत अच्छा Child B।']]) expect(sentenceAt(say, 0, 5)).toBe(first); });
});

const OTHERS = ['the second one', 'the other one', 'another one', 'the last one', 'the little one', 'that one', 'he', 'she', 'they', 'her friend', 'his brother', 'the boy', 'the girl', 'somebody', 'everybody else', 'the third', 'number two', 'doosri wali', 'dusri', 'doosre ne', 'peeche wali', 'usne', 'us ne', 'woh', 'uski behen', 'unhone', 'kisi ne', 'दूसरी वाली', 'दूसरे ने', 'उसने', 'उस ने', 'वो', 'पीछे वाली', 'उसकी बहन'];
const DID = ['did a great cartwheel', 'very good', 'bahut achhi thi', 'ne bahut achha kiya', 'बहुत अच्छी थी'], TOLD = ['sit down', 'bend your knees', 'baith jao', 'बैठ जाओ'];
describe('somebody else in the same sentence', () => {
  // One test for each other person: together they are the same sentences as in one long test, which took over a minute on GitHub.
  const saysOf = (o: string) => DID.flatMap(d => TOLD.flatMap(t => [', ', ' and ', ' '].flatMap(j => [`Child A ${t}${j}${o} ${d}`, `${o} ${d}${j}Child A ${t}`])));
  it('there are enough sentences', () => expect(OTHERS.flatMap(saysOf).length).toBeGreaterThan(3000));
  it.each(OTHERS)('gives no line about the child, wherever it stands and however it is joined: %s', o => {
    const wrong = saysOf(o).filter(say => ask(say, [say, say.split(' ').slice(0, 12).join(' '), 'Child A'].flatMap(quote => ['child', 'parent'].flatMap(part => ['Child A did very well.', quote].map(text => ({ part, child: 'Child A', quote, text }))))).length); expect(wrong).toEqual([]);
  });
  it('in the next sentence it is not taken for the child', () => { for (const o of OTHERS) for (const d of DID) { const O = o[0].toUpperCase() + o.slice(1), say = `Child A bend your knees. ${O} ${d}.`, w = say.split(' '), some = w.flatMap((_, i) => [3, 6, 12].map(n => w.slice(i, i + n).join(' '))); for (const l of ask(say, some.flatMap(quote => ['child', 'parent'].flatMap(part => ['Child A did very well.', quote].map(text => ({ part, child: 'Child A', quote, text })))))) { expect(l.part, say).toBe('child'); expect('Child A bend your knees', say).toContain(l.quote); } } }, 60_000);
  it.each(['Child A one more time', 'Child A use your arms', 'Child A for the first time', 'very good Child A beta', 'Child A is good at the next jump', 'Child A look up'])('nobody else is here: %s', say => expect(otherPerson(say, [])).toBe(false));
});

describe('praise that is not the child’s own', () => {
  it.each([
    'good Child A bend your knees', 'great, Child A sit down', 'very good, Child A bend your knees', 'Child A sit down very good', 'Child A bend your knees, very good', 'good morning Child A', 'good luck Child A', 'Child A be brave', 'Child A do your best', 'Child A make a great bridge', 'Child A try to do it better', 'Child A sit the red shirt was great', 'the red shirt very good Child A sit',
    'Child A said very good', 'Child A watched a very good cartwheel', 'look at Child A very good', 'next to Child A very good', 'Child A that was not very good', 'if Child A did a great cartwheel', 'Child A you could do a great cartwheel', 'Child A will do a very good cartwheel', 'was that very good Child A?', 'Child A almost did a great cartwheel', 'great cartwheel by the red shirt, Child A sit', 'Child A achha', 'achha Child A', 'Child A theek hai', 'okay Child A', 'Child A achha ab baitho', 'Child A bahut achha nahi tha', 'Child A agar bahut achha kiya toh khelenge', 'yes Child A jump', 'Child A well then sit', 'very good Child A ke bhai', 'Child A ko bahut achha laga', 'Child A better than the others',
    'Child A bahut achhe se karo', 'Child A perfect mess', 'Child A very good now stop talking', 'Child A was great until the end when it went wrong', 'Child A was very good last week but today bad', 'Child A have a very good day', 'Child A made a very good mess', 'Child A perfect karo', 'Child A shabash bolo', 'Child A bahut achha hoga', 'very careful Child A', 'Child A too good', 'Child A your shoes are very nice', 'Child A is excellent at talking',
  ])('no parent draft: %s', say => expect(ask(say, all(say, ['parent']))).toEqual([]));
  it('a quote cannot be cut so that it says something else', () => { const say = 'Child A bahut achhe se karo'; expect(ask(say, all(say, ['parent']))).toEqual([]); for (const no of ['Child A did the cartwheel nahi', 'Child A ne cartwheel kiya nahi', 'nobody says Child A did the cartwheel']) expect(ask(no, all(no, ['child'])).filter(l => !/nahi|nobody/.test(l.quote))).toEqual([]); });
  it.each(['you did very well', 'very good straight legs', 'one of you was very good', 'number two did very well', 'the tall girl did very well', 'he did very well', 'doosri wali bahut achhi thi', 'your balance was perfect', 'nobody did the balance beam well'])('one is meant and not named, so nothing for the class: %s', say => expect(ask(say, all(say, ['done', 'worked', 'hard']))).toEqual([]));
  it('for nobody it goes to nobody', () => { for (const say of ['good well done', 'very good', 'shabash', 'bahut achha', 'great cartwheel']) for (const l of ask(say, all(say))) expect(l.child).toBeNull(); });
});

describe('calling the next child is no praise of that child', () => {
  it.each([
    'Bahut badhiya Child A ki baari', 'शाबाश Child A की बारी', 'well done Child A now you try', 'Very good Child A, you are next', 'good serve Child A your turn', 'Shabash Child A, ab tum', 'very good Child A is next', 'very good Child A, your turn', 'very good Child A turn', 'bahut badhiya Child A ki bari', 'well done Child A, you’re next', "well done Child A, you're next", 'very good Child A, go next', 'very good Child A you next', 'very good Child A, up next',
    'very good Child A next', 'very good Child A beta next', 'very good Child A now', 'shabash Child A ab', 'very good Child A, now your turn', 'very good Child A, now it’s your go', 'shabash Child A, ab aap', 'शाबाश Child A, अब तुम', 'शाबाश Child A, अब आप', 'शाबाश Child A, अब आपकी बारी', 'very good Child A, come', 'very good Child A come here', 'shabash Child A, aao', 'shabash Child A aa jao', 'शाबाश Child A आओ', 'very good Child A, start', 'shabash Child A, shuru karo', 'शाबाश Child A, शुरू करो', 'very good Child A, go ahead', 'excellent Child A, you try',
    'shabash Child A, tum karo', 'शाबाश Child A, तुम करो', 'shabash Child A ka number', 'शाबाश Child A का नंबर', 'very good Child A, your chance', 'very good Child A, you go', 'वेरी गुड Child A, योर टर्न', 'very good Child A, your tu\u200Brn', 'your turn, Child A very good', 'now you, Child A very good',
  ])('%s', say => { const kept = ask(say, all(say, ['child', 'parent'])); expect(kept.filter(l => l.part === 'parent')).toEqual([]); for (const l of kept) expect(l.text).not.toMatch(/good|well|excellent|badhiya|shabash|शाबाश|गुड/i); });
  it.each(['very good Child A, next week we do the forward roll', 'well done Child A, see you next class', 'very good Child A, now bend your knees', 'Child A very good balance today', 'Child A, very good now', 'shabash Child A, ghutne seedhe rakho'])('praise and then a plan or a request stays praise: %s', say => expect(ask(say, [{ part: 'child', child: 'Child A', quote: say, text: say }]).length).toBe(1));
});

/** Orders and calls of a class, made up by hand: none of these words stands in the closed form of a parent draft, and none is looked for by name. */
const ORDERS = ['go', 'now go', 'now', 'get ready', 'stand up', 'on the mat', 'on the beam', 'beam', 'cartwheel', 'jump', 'long jump', 'forward roll', 'show me', 'your cartwheel', 'you do the cartwheel', 'back to the line', 'ready', 'ok', 'okay go', 'so', 'you', 'let us see', 'move', 'quickly', 'line up', 'after that', 'keep going', 'one more', 'are you ready', 'is on the mat', 'bend your knees',
  'chalo', 'ab chalo', 'ab karo', 'ab tera number', 'ab dikhao', 'khade ho jao', 'jaldi', 'taiyaar ho jao', 'mat pe', 'ghutne seedhe rakho', 'ki taraf dekho', 'ab balance', 'aage', 'tumhara cartwheel', 'phir se',
  'चलो', 'अब करो', 'अब', 'तैयार हो जाओ', 'खड़े हो जाओ', 'जल्दी', 'अब दिखाओ', 'आगे', 'बैलेंस', 'घुटने सीधे रखो', 'फिर से', 'मैट पर', 'गो', 'नाउ यू', 'रेडी'];
const CALLS = ['now', 'and now', 'and', 'so', 'ok', 'okay now', 'next', 'then', 'let us see', 'ready', 'you', 'ab', 'aur', 'aur ab', 'chalo', 'phir', 'अब', 'और', 'चलो', 'फिर', 'नाउ'];
const PRAISED = ['well done', 'very good', 'excellent', 'good job', 'super', 'great cartwheel', 'proud of you', 'shabash', 'bahut badhiya', 'bahut achha', 'arre wah', 'शाबाश', 'बहुत अच्छा', 'वेरी गुड', 'बहुत बढ़िया'];
/** Each run of whole comma parts is a quote; no other can be a draft (wholeParts). */
const draftsOf = (say: string) => { const p = say.split(', '), runs = p.flatMap((_, i) => p.slice(i).map((_, n) => p.slice(i, i + n + 1).join(', '))); return ask(say, runs.map(quote => ({ part: 'parent', child: 'Child A', quote, text: 'Child A did very well.' }))).map(l => l.quote); };
describe('a parent draft has a closed form: nothing is left over', () => {
  it.each(PRAISED)('no draft when a call or an order stands beside: %s', p => {
    const says = [...ORDERS.flatMap(o => [`${p} Child A, ${o}`, `${p} Child A ${o}`, `${p}, Child A ${o}`, `${p}, Child A, ${o}`, `${o}, Child A ${p}`, `${o}, ${p} Child A`, `Child A, ${p}, ${o}`]), ...CALLS.flatMap(c => [`${p}, ${c} Child A`, `${p} ${c} Child A`, `${p}, ${c}, Child A`, ...(c === 'ok' ? [] : [`${c} Child A, ${p}`, `${c} Child A ${p}`])])]
      // "ok, Child A very good" only opens the praise that follows.
      .filter(say => !/^ok, /.test(say));
    expect(says.filter(say => draftsOf(say).length)).toEqual([]);
  });
  it.each(['well done Child A, now go', 'well done Child A, get ready', 'now Child A, very good', 'shabash Child A, ab tera number', 'shabash Child A, chalo', 'शाबाश Child A, अब करो', 'well done Child A get ready', 'Child A shabash cartwheel', 'shabash cartwheel Child A', 'very good Child A - go', 'very good Child A... go', 'very good Child A; go', 'very good Child A straight back', 'very good Child A and go', 'very good Child A, great, go'])('no draft: %s', say => expect(ask(say, all(say, ['parent']))).toEqual([]));
  it.each(['wow, Child A, amazing', 'ok Child A, very good', 'very good Child A, excellent balance', 'very good Child A straight legs today', 'Child A very good on the beam', 'aaj Child A ne bahut achha kiya', 'shabash Child A, bahut achha balance'])('clear praise stays a draft: %s', say => expect(draftsOf(say)).toContain(say));
});

describe('a parent draft takes whole parts of the sentence', () => {
  it.each([['very good Child A straight legs', 'very good Child A'], ['wow very good Child A', 'very good Child A'], ['Child A did a very good cartwheel today', 'Child A did a very good cartwheel']])('%s, cut to: %s', (say, cut) => { const kept = (quote: string) => ask(say, [{ part: 'parent', child: 'Child A', quote, text: 'Child A did very well.' }]).map(l => l.quote); expect(kept(say)).toEqual([say]); expect(kept(cut)).toEqual([]); });
  it('from one comma to another is whole', () => { const say = 'shabash Child A, ghutne seedhe rakho'; expect(wholeParts(say, 'shabash Child A')).toBe(true); expect(wholeParts(say, 'ghutne seedhe rakho')).toBe(true); expect(wholeParts(say, 'Child A')).toBe(false); expect(wholeParts(say, 'ghutne seedhe')).toBe(false); expect(wholeParts(say, 'Child B')).toBe(false); });
});

describe('what is shown', () => {
  it('about a child and about the class: the exact words, never the sentence of the AI', () => {
    const says = ['very good Child A straight legs', 'Child A ghutne seedhe rakho', 'Child A did the cartwheel for the first time', 'everybody did the balance beam very well', 'the balance beam was difficult for everybody today', 'next class we will practise the forward roll again', 'shabash Child A, ghutne seedhe rakho']; let some = 0;
    for (const say of says) for (const l of ask(say, all(say))) { some++; expect(say).toContain(l.quote); if (l.child) expect(l.quote).toMatch(PROOF(l.child)); if (l.part === 'parent') expect(l.text).toBe(`Today in class the coach said about ${l.child}: “${l.quote}”.`); else if (!l.text.startsWith('You could ')) expect(l.text).toBe(l.quote); }
    expect(some).toBeGreaterThan(50);
  }, 60_000);
  it('the phone looks again and comes to the same lines', () => { for (const say of ['very good Child A straight legs', 'Child A ने बहुत अच्छा बैलेंस किया', 'everybody did the balance beam very well', 'अगली क्लास में कार्टव्हील करेंगे', 'the balance beam was difficult for everybody today']) { const once = [...new Map(ask(say, all(say)).map(l => [`${l.part} ${l.child} ${l.text.toLowerCase()}`, l])).values()]; expect(once.length, say).toBeGreaterThan(0); expect(ask(say, once)).toEqual(once); } });
  it('a suggestion stays a suggestion, and holds no praise of its own', () => { const say = 'the balance beam was difficult for everybody today', next = (text: string) => ask(say, [{ part: 'next', child: null, quote: say, text }]).map(l => l.text); expect(next('You could practise the balance beam again.')).toEqual(['You could practise the balance beam again.']); expect(next('You could tell everybody how brilliant the balance beam was.')).toEqual([]); expect(next('Child A could practise the balance beam.')).toEqual([]); });
  it('a request is not told as done, nor as what worked or was hard, also not in the coach’s words', () => { for (const say of ['everybody bend your knees', 'sab log ghutne modo', 'achha sab log line mein khade ho jao']) expect(ask(say, all(say, ['done', 'worked', 'hard']))).toEqual([]); });
  it('a comparison or a score in the coach’s words is not shown', () => { for (const say of ['Child A better than the rest', 'Child A 9 out of 10 today']) expect(ask(say, all(say))).toEqual([]); });
});

describe('praise of one child alone stays', () => {
  it('counted on a list of its own', () => {
    const lost = (part: string) => ONE_CHILD_PRAISE.filter(say => !ask(say, [{ part, child: 'Child A', quote: say, text: 'Child A did very well.' }]).length);
    // Told in the pull request. A change here is a change for the parents: look at it, do not only change the list.
    // 31 Dec: "shabash Child A, ghutne seedhe rakho" holds an order, and an order is not told from a call to the next child ("shabash Child A, ab karo"). So it is no draft any more; the child line stays.
    expect({ of: ONE_CHILD_PRAISE.length, parent: lost('parent'), child: lost('child') }).toMatchInlineSnapshot(`
      {
        "child": [
          "beautiful handstand, Child A",
        ],
        "of": 42,
        "parent": [
          "beautiful handstand, Child A",
          "shabash Child A, ghutne seedhe rakho",
        ],
      }
    `);
  });
  it('praiseIn tells which praise is whose', () => { expect(praiseIn('very good Child A straight legs', 'Child A', [])).toEqual({ any: true, own: true, all: true, clear: true }); expect(praiseIn('very good Child A, sit, great cartwheel', 'Child A', ['cartwheel'])).toEqual({ any: true, own: true, all: false, clear: false }); expect(praiseIn('Child A bend your knees', 'Child A', [])).toEqual({ any: false, own: false, all: true, clear: false }); });
});
