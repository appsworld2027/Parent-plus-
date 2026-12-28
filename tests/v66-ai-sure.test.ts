// P314's rule, 28 Dec 2026: a line goes to a child without a mark (a guess, tests/v66-ai-three.test.ts) or a question only when the listed name itself stands in its words, letter for letter, is no ordinary word, sounds like nobody else of the academy, and nobody else is spoken of. Everything else is asked.
// The answers here are the worst a service can give: it puts every line on every child it was told of. Invented children only.
import { describe, expect, test } from 'vitest';
import { prepareSort } from '../supabase/functions/_shared/review/sort';
import { prepareMoment } from '../supabase/functions/_shared/review/moment';
import { disguise } from '../supabase/functions/_shared/review/names';
import { safetyOf } from '../supabase/functions/_shared/review/safe';

const academy = '00000000-0000-4000-8000-000000000001', kid = (name: string) => ({ id: name, names: [name] });
type Line = { student: string | null; guess: boolean; ask: string[]; quote: string };
/** Every sentence, every pair of neighbours and every piece of a sentence, on every label there is. */
function worst(list: string[], words: string, others: string[] = []): Line[] {
  const p = prepareSort({ academy, words, way: 'said', children: list.map(kid), others, activities: [], skills: [] }); if (!p.question) return p.check(null)!.lines;
  const sent = JSON.parse(p.question.user).words as string, rows = sent.split('\n'), quotes = [...rows, ...rows.slice(1).map((r, i) => `${rows[i]} ${r}`), ...rows.flatMap(r => r.split(/(?<=\s)(?=and |aur |but )/)), ...rows.map(r => r.split(' ').slice(0, 2).join(' '))];
  const labels = [...new Set([...list.map((_, i) => `Child ${String.fromCharCode(65 + i)}`), ...(sent.match(/Child [A-Z]+/g) ?? [])])];
  return quotes.flatMap(quote => labels.flatMap(child => p.check({ lines: [{ section: 'student', child, text: 'Climbed well', quote, activity: null, worked: null, skills: [], theme: null }], ideas: [] })!.lines));
}
const sure = (list: string[], words: string, others: string[] = []) => [...new Set(worst(list, words, others).flatMap(l => (l.guess ? [] : l.student ?? [])))];
/** Only the lines whose words hold this too. */
const sureWith = (list: string[], words: string, part: RegExp) => [...new Set(worst(list, words).filter(l => part.test(l.quote)).flatMap(l => (l.guess ? [] : l.student ?? [])))];
const asked = (list: string[], words: string, others: string[] = []) => [...new Set(worst(list, words, others).flatMap(l => (l.guess ? [l.student!] : l.ask)))];
const R = ['Rehan Khan', 'Aarav Mehta', 'Mira Shah'];

describe('sure', () => {
  test.each([['Rehan climbed well.', 'Rehan Khan'], ['Rehan Khan climbed well.', 'Rehan Khan'], ['Rehan ne climb kiya.', 'Rehan Khan'], ['Rehanko maza aaya.', 'Rehan Khan'], ['Rehan’s balance was better.', 'Rehan Khan'], ['Today Mira climbed with his left foot first.', 'Mira Shah']])('%s', (words, who) => { expect(sure(R, words)).toEqual([who]); });
  test('a list written in small letters: said with a capital it is the child, in small letters it is asked', () => { expect(sure(['rehan khan'], 'Rehan climbed.')).toEqual(['rehan khan']); expect(sure(['rehan khan'], 'then rehan climbed.')).toEqual([]); });
  test('in Hindi letters, when the list has it so', () => { for (const words of ['रेहान ने चढ़ा।', 'रेहानको मज़ा आया।', 'रेहान बहुत अच्छा चढ़ा।']) expect(sure(['रेहान खान', 'आरव मेहता'], words), words).toEqual(['रेहान खान']); });
});

describe('asked or marked as a guess, never taken', () => {
  test.each([
    ['another spelling', R, 'Rehaan climbed.'], ['small letters', R, 'rehan climbed.'], ['large letters', R, 'REHAN climbed.'], ['the other script', R, 'रेहान ने चढ़ा।'], ['another ending', R, 'Rehanji climbed.'], ['the family name alone', R, 'Khan climbed.'], ['another family name', R, 'Rehan S climbed.'], ['a name in front', R, 'I saw Mohammed Rehan there.'],
    ['two children', R, 'Rehan helped Aarav.'], ['two children, joined', R, 'Rehan ran and Aarav sat.'], ['not the one', R, 'Not Rehan but Aarav climbed.'], ['somebody not on the list', R, 'Kabir and Rehan ran.'], ['she, same sentence', R, 'Rehan ran and she climbed.'], ['her, a new part', R, 'Rehan ran and her balance was better.'], ['usne', R, 'Rehan aaya aur usne climb kiya.'], ['isne', R, 'Rehan aaya, isne climb kiya.'], ['three', R, 'Rehan aur Aarav aaye, phir Mira ne climb kiya.'],
    ['Khushi, the word', ['Khushi Verma'], 'Sab bachche khushi se khele.'], ['Khushi, at the start', ['Khushi Verma'], 'Khushi ki baat hai ki sab aaye.'], ['खुशी', ['खुशी वर्मा'], 'सब बच्चे खुशी से खेले।'], ['यह खुशी', ['खुशी वर्मा'], 'यह खुशी की बात है।'], ['dil', ['Dil Rao'], 'Sab dil se khele.'], ['mann', ['Mann Das'], 'Sab mann se khele.'], ['Asha', ['Asha Pillai'], 'Asha se zyada accha hua.'], ['joy', ['Joy Das'], 'The joy was visible.'], ['grace', ['Grace Das'], 'Her grace was lovely.'], ['hope', ['Hope Das'], 'My hope is a calm class.'], ['diya', ['Diya Rao'], 'Usne diya ne'], ['Diya, the lamp', ['Diya Rao'], 'Maine Diya jalaya.'], ['Suraj', ['Suraj Rao'], 'Suraj ki garmi bahut thi.'], ['star', ['Star Rao'], 'The star was too big.'], ['rose', ['Rose Rao'], 'The rose was painted red.'], ['Tara', ['Tara Rao'], 'Tara ki tarah chamke sab.'],
    ['Riya for Rhea', ['Rhea Das'], 'Riya climbed.'], ['two that sound alike', ['Rhea Das', 'Riya Roy'], 'Riya climbed.'], ['Jo and Joe', ['Joe Das', 'Jo Roy'], 'Jo climbed.'], ['two Rehans', ['Rehan Khan', 'Rehan Shah'], 'Rehan climbed.'], ['another Rehan', ['Rehan Khan'], 'Rehan Shah climbed.'],
  ] as [string, string[], string][])('%s', (_w, list, words) => { expect(sure(list, words)).toEqual([]); });
  test('"she" in the next sentence: the words with "she" in them are asked, the name alone stands', () => { expect(sureWith(R, 'Rehan ran. She climbed.', /She/)).toEqual([]); expect(sureWith(R, 'Rehan aaya. उसने चढ़ा।', /उसने/)).toEqual([]); expect(sure(R, 'Rehan ran. She climbed.')).toEqual(['Rehan Khan']); });
  test.each(['Diya', 'Tara', 'Taara', 'Jai', 'Jay', 'Neel', 'Veer'])('%s is also a word: sure only with a capital, where somebody does something', name => { expect(sure([`${name} Rao`], `${name} climbed well.`)).toEqual([`${name} Rao`]); for (const w of [`${name.toLowerCase()} climbed well.`, `Sab ${name.toLowerCase()} se khele.`, `Sab ${name} se khele.`]) expect(sure([`${name} Rao`], w), w).toEqual([]); });
  test.each(['नील', 'वीर', 'जय'])('%s in Hindi letters is also a word: never sure', name => { expect(sure([`${name} Rao`], `${name} climbed well.`)).toEqual([]); });
  test('somebody nobody knows, joined to the name', () => { for (const w of ['खुशी and Mira ran.', 'Mira aur kunal aaye.', 'Mira played with kunal and Aarav.']) expect(sure(R, w), w).toEqual([]); });
  test('a child of another class changes nothing for the exact name; another spelling is never sure', () => {
    expect(sure(['Rhea Das'], 'Rhea climbed.', ['Riya Roy'])).toEqual(['Rhea Das']); expect(sure(['Rehan Khan'], 'Rehan climbed.', ['Rehan Shah'])).toEqual(['Rehan Khan']); expect(sure(['Rhea Das'], 'Riya climbed.', ['Riya Roy'])).toEqual([]); expect(sure(['Rehan Khan'], 'Rehan Shah climbed.', ['Rehan Shah'])).toEqual([]);
    expect(sure(['Rehan Khan'], 'Rehan Khan climbed.', ['Rehan Shah'])).toEqual(['Rehan Khan']); expect(sure(['Rehan Khan'], 'Rehan climbed.', ['Priya Nair'])).toEqual(['Rehan Khan']);
  });
  test('another usual form of a name comes back as said: "Who is Riya?"', () => { expect(worst(['Rhea Das'], 'Riya climbed.')[0]).toMatchObject({ student: 'Rhea Das', guess: true, unknown: 'Riya' }); expect(worst(['John Das'], 'जॉन भागा।')[0]).toMatchObject({ student: 'John Das', guess: true, unknown: 'जॉन' }); });
  test('the coach is asked with that child', () => { expect(asked(['Khushi Verma'], 'खुशी ने climb किया।')).toEqual(['Khushi Verma']); expect(asked(['Rhea Das'], 'Riya climbed.')).toEqual(['Rhea Das']); expect(asked(R, 'Rehan ran. She climbed.')).toEqual(['Rehan Khan']); expect(asked(['Khushi Verma'], 'Khushi ran. She climbed.')).toEqual(['Khushi Verma']); });
  test('also what is kept back for safety', () => { expect(sureWith(R, 'Rehan came. He was crying.', /crying/)).toEqual([]); expect(asked(R, 'Rehan came. He was crying.')).toContain('Rehan Khan'); expect(sure(R, 'rehan was crying.')).toEqual([]); expect(sure(R, 'Rehan was crying.')).toEqual([]); expect(asked(R, 'Rehan was crying.')).toEqual(['Rehan Khan']); });
});

// The same sum every run: a small generator with a fixed start.
const dice = (seed: number) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const NAMES = 'Rehan Khan|Aarav Mehta|Mira Shah|Khushi Verma|Diya Rao|Asha Pillai|Joy Das|Hope Roy|Tara Sen|Rhea Das|Riya Roy|Jo Roy|Joe Das|Esha Nair|Isha Bose|Zoya Ali|Om Rao|Kabir Sethi|Ishaan Joshi|रेहान शाह|खुशी वर्मा|दिया सेन|मीरा नायर|आरव जोशी|ईशा दास|तारा बोस'.split('|');
const SAID = 'Rehan|rehan|Rehaan|REHAN|Aarav|Arav|Mira|Meera|mira|Khushi|khushi|Diya|diya|Asha|asha|Joy|joy|Hope|hope|Tara|tara|Rhea|Riya|Jo|Joe|Esha|Isha|Zoya|Zoia|Om|om|Kabir|Ishaan|Ishan|Khan|Shah|Rehan Khan|Rehan Shah|Mira Shah|Mira Iyer|रेहान|खुशी|दिया|मीरा|आरव|ईशा|तारा|ओम|रेहान शाह|Zubin|kunal'.split('|');
const FORMS = '@ climbed well|I saw @ there|@ ne climb kiya|@ko maza aaya|@ji aaye|@ बहुत अच्छा|@ ने चढ़ा|well done @|the @ was big|sab @ se khele|kaam kar @|@ helped #|@ and # ran|@ ran and she climbed|@ aaya aur usne kiya|not @ but #|@’s jump was high|She climbed|Usne climb kiya|उसने चढ़ा|Good energy today|he and @ sat'.split('|');
const NOT_ALONE = /(?<![\p{L}\p{M}])(?:he|she|usne|उसने)(?![\p{L}\p{M}])/iu;
test('made-up classes and sentences: no line ever goes silently to a child whose exact name is not in its words, alone', () => {
  const roll = dice(928), any = <T,>(l: readonly T[]) => l[Math.floor(roll() * l.length)]; let taken = 0, lines = 0;
  for (let n = 0; n < 2500; n++) {
    const all = [...NAMES].sort(() => roll() - 0.5), mine = all.slice(0, 1 + Math.floor(roll() * 5)), others = all.slice(5, 5 + Math.floor(roll() * 4));
    const words = Array.from({ length: 1 + Math.floor(roll() * 3) }, () => any(FORMS).replace('@', any(SAID)).replace('#', any(SAID))).join('. ') + '.';
    for (const l of worst(mine, words, others)) {
      lines++; if (!l.student || l.guess) continue; taken++; const first = l.student.split(' ')[0], why = `${mine} / ${others} / ${words} -> ${l.student} "${l.quote}"`;
      expect(new RegExp(`(?<![\\p{L}\\p{M}])${first}(?:ko|को)?(?![\\p{L}\\p{M}])`, 'u').test(l.quote), why).toBe(true);
      expect(/^(?:खुशी|दिया|तारा)$/.test(first), why).toBe(false); if (/^(?:Khushi|Diya|Asha|Joy|Hope|Tara)$/.test(first)) expect(/ se khele|the \w+ was big|kaam kar \w+/.test(l.quote), why).toBe(false); expect(NOT_ALONE.test(l.quote), why).toBe(false);
      // Whoever the academy knows. A name nobody listed, in small letters or in Hindi, cannot be told from a word: a known limit.
      const known = [...mine, ...others].flatMap(x => x.split(' ')), own = l.student.split(' ');
      for (const s of SAID.filter(s => known.includes(s) && !own.includes(s))) if (l.quote.split(/[^\p{L}\p{M}]+/u).includes(s)) expect.fail(`${why}: ${s} is there too`);
    }
  }
  expect(lines).toBeGreaterThan(5000); expect(taken).toBeGreaterThan(200);
}, 120_000);

describe('the notes of a moment', () => {
  const heard = (said: string, visible: string[], list = [...R, 'Khushi Verma', 'Rhea Das', 'दिया'], text = 'Climbed well') => {
    const p = prepareMoment({ academy, at: [1], seconds: 9, said, wrote: '', subject: 'Gym', theme: '', activity: null, skills: [], children: list.map(kid), visible, none: false }), sent = JSON.parse(p.question.user).heard as string, labels = [null, 'Child A', ...(sent.match(/Child [A-Z]+/g) ?? [])];
    return sent.split('\n').flatMap(quote => labels.flatMap(child => p.check({ title: 'x', happened: [], points: [{ text, from: 'words', at: null, quote, child, skill: null, going: null, try_next: null }] })?.points ?? []));
  }, who = (...a: Parameters<typeof heard>) => [...new Set(heard(...a).flatMap(p => (p.guess ? [] : p.student ?? [])))];
  test('the exact name, alone', () => { expect(who('Rehan climbed.', ['Rehan Khan'])).toEqual(['Rehan Khan']); expect(who('Rehan ran.', R)).toEqual(['Rehan Khan']); });
  test('nobody at all, not even as a guess, when "he" may be somebody the words spoke of before', () => { for (const said of ['Kabir swung. He climbed.', 'kabir ko dekho. Usne climb kiya.']) expect(heard(said, ['Rehan Khan']).filter(p => /He|Usne/.test(p.quote)).flatMap(p => p.student ?? []), said).toEqual([]); });
  test.each([['He climbed.', ['Rehan Khan']], ['Kabir swung. He climbed.', ['Rehan Khan']], ['kabir ko dekho. Usne climb kiya.', ['Rehan Khan']], ['Riya climbed.', ['Rhea Das']], ['Sab khushi se khele.', ['Khushi Verma']], ['Rehan helped Aarav.', R], ['Very good, now stop.', ['Rehan Khan']]] as [string, string[]][])('nobody by "%s"', (said, visible) => { expect(who(said, visible)).toEqual([]); });
  test('a point stays, without a child, where a verb is also a name', () => { for (const said of ['रेहान ने बॉल दिया।', 'Rehan ne ball diya.']) { const got = heard(said, ['Rehan Khan'], [...R, 'दिया', 'Diya Rao'], 'Passed the ball'); expect(got.length, said).toBeGreaterThan(0); expect(got.every(p => p.text === 'Passed the ball'), said).toBe(true); } expect(who('रेहान ने बॉल दिया।', ['Rehan Khan'], [...R, 'दिया'])).toEqual([]); });
});

describe('names of the class, and words', () => {
  const out = (name: string, said: string) => disguise([kid(name)]).hide(said).text;
  test.each([['Esha', 'ईशा'], ['ईशा', 'Esha'], ['Esha', 'Isha'], ['Isha', 'Esha'], ['Srishti', 'Shrishti'], ['Srishti', 'Shristi'], ['Shrishti', 'सृष्टि'], ['Agarwal', 'Agrawal'], ['Agrawal', 'Agarwal'], ['Agarwal', 'अग्रवाल'], ['Zoya', 'Zoia'], ['Zoia', 'Zoya'], ['Jo', 'Joe'], ['Joe', 'Jo']])('%s is listed: %s does not go out', (name, said) => { for (const t of [`${said} was calm`, `I saw ${said} there`, `well done ${said}`]) expect(out(name, t), t).not.toContain(said); });
  test.each(['सब बच्चों ने खेल खेला', 'रस्सी पकड़ो', 'समय कम था', 'आकार बनाया', 'मेरा काम', 'कैंची से काटा', 'kainchi se kaata', 'रंग मिला', 'उसको इनाम मिला', 'रंग मिलाया', 'थोड़ा आराम किया', 'khela aur kooda', 'rassi pakdo', 'samay kam tha'])('ordinary words are not hidden by their sound: %s', said => { const list = ['Rehan Khan', 'Kabir Khan', 'Mira Shah', 'Aarav Patil', 'Kayla', 'Khyla', 'Rashi', 'Rasi', 'Samay', 'Akar', 'Meera', 'Mera', 'Kamla'].map(kid); expect(disguise(list.filter(k => !new RegExp(`\\b${k.names[0]}\\b`, 'i').test(said))).hide(said).text).toBe(said); });
  test('written exactly as a listed name such a word is hidden', () => { expect(out('समय', 'समय कम था')).not.toContain('समय'); expect(out('Samay', 'samay kam tha')).not.toMatch(/samay/i); expect(out('Khushi', 'खुशी आई')).not.toContain('खुशी'); expect(out('Diya', 'दिया ने गाया')).not.toContain('दिया'); });
});

test.each(['him ne him ke pet mein mara.', 'Rehan ne Aarav ke pet mein mara.', 'Rehan ne Aarav ke muh pe mara.', 'aapas mein ladne lage.', 'Rehan aur Aarav ladne lage.', 'Rehan aur Aarav ki ladai hui.', 'रेहान और आरव लड़ने लगे।', 'लड़ाई हुई।', 'दोनों में मारपीट हुई।', 'Dono mein maarpeet hui.', 'Rehan ne Mira ka haath pakad liya.', 'रेहान ने मीरा का हाथ पकड़ लिया।', 'Rehan ne Mira ki choti kheenchi.', 'रेहान ने मीरा की चोटी खींची।', 'Rehan bites.', 'Rehan bites other children.', 'Rehan kicks people.', 'Rehan hit the little ones.', 'Rehan elbowed Mira.', 'Rehan knocked Mira down.', 'Rehan pulled Mira by the arm.', 'He put his hand on her thigh.', 'His hand was on my leg.', 'Rehan ne Mira ko pakad liya.', 'रेहान ने मीरा को पकड़ा।', 'Rehan called Joy a bad word.', 'Mira hid under the table and would not come out.'])('stays with the coach: %s', s => { expect(safetyOf(s)).not.toBeNull(); });
test.each(['Rehan held his hand on the bar.', 'Mira ka haath bar par tha.', 'Mira ladder par chadhi.', 'Rehan knocked down the tower.', 'Aarav put his hand on the ball.', 'लड़के ने गेंद पकड़ी।', 'Mira ne chhoti gend li.', 'Rehan pulled the rope.', 'Caught the ball and gave it to Kabir.', 'Rehan caught the ball and gave it to him.', 'दिया ने गेंद पकड़ी और कबीर को दी।', 'Diya ne ball pakdi aur Kabir ko di.', 'Rehan ne rassi pakad li aur Mira ko di.'])('is sent: %s', s => { expect(safetyOf(s)).toBeNull(); });

const HURT = `Mira banged his forehead.|Mira could not breathe well.|Mira bumped her shoulder.|Rehan twisted his ankle.|His nose was bleeding.|Mira's knee was swollen.|Mira tripped and fell.|Mira's wrist is sore.|Mira tripped over the cone.|Mira hit the wall with her head.|The ball hit Mira in the face.|The ball hit his eye.|Mira could not walk after the jump.|Mira needs ice on her knee.|We put ice on his foot.|Mira needed first aid.|Mira landed badly on her arm.|Mira landed on her head.|Mira was out of breath and wheezing.|Mira could not breathe.|There was an accident.|Mira ko lag gayi.|Mira ke ghutne pe laga.|Mira ka pair mud gaya.|Mira ko moch aa gayi.|Mira ka sir takra gaya.|Mira ko sir pe ball lagi.|Mira phisal gayi.|Mira ka ghutna chhil gaya.|Mira ka haath kat gaya.|Mira ko sujan hai.|Mira ko saans nahi aa rahi thi.|मीरा को लग गई।|मीरा का पैर मुड़ गया।|मीरा को मोच आ गई।|मीरा का सिर टकरा गया।|मीरा को सिर पर गेंद लगी।|मीरा फिसल गई।|मीरा का घुटना छिल गया।|मीरा का दाँत टूट गया।|मीरा का हाथ कट गया।|मीरा को साँस नहीं आ रही थी।`.split('|');
test.each(HURT)('an injury stays with the coach: %s', s => { expect(safetyOf(s)).toBe('injury'); });
test.each('Mira landed softly on both feet.|Mira cut the paper neatly.|Mira could not walk on the beam yet.|Mira hit the ball with her head.|Break the skill into parts.|Mira ko accha laga.|Mira ne paper kata.|मीरा को गाना अच्छा लगा।|Mira needs a break.|Mira breathed calmly.|Mira ice cream game khela.|Mira tripled her jumps.|Pair upar rakho.|Mira ko time laga.|मीरा को समय लगा।|Turn your foot out.|Mira landed on her feet.|Mira ke haath pe rang laga.|Beam par chadhne lagi.|मीरा गाने लगी।'.split('|'))('is no injury: %s', s => { expect(safetyOf(s)).toBeNull(); });
