// V6.6 (10-V6.6-CHANGES 6.4 "Names"): what goes to an AI service holds "Child A", never a name; what comes back holds the names again. Invented children only.
import { describe, expect, test } from 'vitest';
import { disguise } from '../supabase/functions/_shared/review/names';
import { namesIn } from '../src/shared/childNames';

const kid = (id: string, ...names: string[]) => ({ id, names });
const CLASS = [kid('mira1', 'Mira Shah'), kid('mira2', 'Mira Iyer'), kid('rehan', 'Rehan Khan', 'Golu'), kid('aarav', 'Aarav Patil'), kid('joy', 'Joy Mathew'), kid('diya', 'Diya Rao')];
const hidden = (text: string, children = CLASS, others: string[] = []) => { const d = disguise(children, others), h = d.hide(text); return { d, h, text: h.text, ids: h.labels.map(l => d.who(l)?.ids ?? []) }; };

describe('names become labels', () => {
  test.each([
    ['a first name', 'Rehan was brave.', 'Child C was brave.', ['rehan']],
    ['a full name', 'Today Mira Iyer helped.', 'Today Child B helped.', ['mira2']],
    ['a nickname the app knows', 'Golu enjoyed the beam.', 'Child C enjoyed the beam.', ['rehan']],
    ['small letters', 'then rehan khan ran', 'then Child C ran', ['rehan']],
    ['with an apostrophe', 'Rehan’s balance and Aarav\'s jump', 'Child C’s balance and Child D\'s jump', ['rehan', 'aarav']],
    ['another spelling of the same sound', 'Arav landed well.', 'Child D landed well.', ['aarav']],
    ['Hindi letters', 'रेहान ने अच्छा किया', 'Child C ने अच्छा किया', ['rehan']],
    ['Marathi, the ending joined on', 'आरवने उडी मारली', 'Child Dने उडी मारली', ['aarav']],
    ['Bengali letters', 'আরভ ভালো', 'Child D ভালো', ['aarav']],
    ['Gujarati letters', 'રેહાન સારું', 'Child C સારું', ['rehan']],
  ])('%s', (_what, said, sent, ids) => { const r = hidden(said); expect(r.text).toBe(sent); expect(r.ids.flat()).toEqual(ids); });

  test('a name on the list in Hindi letters is found in Latin ones', () => { expect(hidden('Meera was calm', [kid('m', 'मीरा')]).text).toBe('Child A was calm'); });
  test('two Miras: the same label, and both are asked', () => { const r = hidden('Mira was shy. Mira tried again.'); expect(r.h.labels).toHaveLength(1); expect(r.ids).toEqual([['mira1', 'mira2']]); expect(r.text).not.toMatch(/mira/i); });
  test('Mira and Meera sound the same: asked, not guessed', () => { expect(hidden('Mira was shy', [kid('a', 'Mira'), kid('b', 'Meera')]).ids).toEqual([['a', 'b']]); });
  test('a family name two children share is asked', () => { expect(hidden('Shah was late', [kid('a', 'Mira Shah'), kid('b', 'Kabir Shah')]).ids).toEqual([['a', 'b']]); });
  test.each(['It was a miracle and an admirable class', 'The mirage of rehanabad is no word', 'मेरा बेटा नहीं, मेरी क्लास', 'mera class accha tha'])('a name inside another word, or a word that only looks like it, stays: %s', said => { expect(hidden(said).text).toBe(said); });
  test('a name that is also a word is the child only where it reads like a name', () => {
    expect(hidden('It was a joy to teach. Joy was happy, and then Joy ran.').text).toBe('It was a joy to teach. Child E was happy, and then Child E ran.');
    expect(hidden('usne ball diya. Diya ne ball pakda.').text).toBe('usne ball diya. Child F ne ball pakda.');
    expect(hidden('उसने बॉल दिया। दिया ने पकड़ा।').text).toBe('उसने बॉल दिया। Child F ने पकड़ा।');
    expect(hidden('We may do this in May. Will all come?', [kid('m', 'May Roy'), kid('w', 'Will Roy')]).text).toBe('We may do this in May. Will all come?');
  });
  test('a name that is not on the list goes out as a label too, and is known as unknown', () => {
    const r = hidden('Kiyan was unsure. We asked Zoya to help.'); expect(r.text).not.toMatch(/kiyan|zoya/i); expect(r.h.labels.map(l => r.d.who(l)?.unknown)).toEqual(['Kiyan', 'Zoya']);
    expect(hidden('Everyone was calm. Today was good. Balance was hard. On Monday we play Football.').text).toBe('Everyone was calm. Today was good. Balance was hard. On Monday we play Football.');
  });
  test.each([['in Hindi, before ने', 'काव्या ने मदद की', /काव्या/], ['the same in Latin letters', 'kavya ne madad ki', /kavya/], ['beside a child', 'Sam and Rehan paired up', /Sam/], ['in a list', 'Rehan, Priya and Aarav built a tower', /Priya/]])('a name that is not on the list, %s', (_w, said, name) => { const r = hidden(said); expect(r.text).not.toMatch(name); expect(r.h.labels.some(l => r.d.who(l)?.unknown)).toBe(true); });
  test.each(['बच्चों ने मिलकर खेला', 'सब ने गाया', 'दोनों ने इंतज़ार किया', 'bachchon ne khela', 'Purple was the favourite', 'Jumping and clapping was fun', 'किसी ने नहीं सुना'])('ordinary words stay: %s', said => { expect(hidden(said).text).toBe(said); });
  test('a grown-up with a child’s family name is not the child', () => { for (const t of ['Mr. Rao', 'Mrs Rao', 'Dr. Rao']) { const r = hidden(`${t} came by`); expect(r.text).not.toMatch(/Rao/); expect(r.ids).toEqual([[]]); } });
  test('an s written straight onto the name', () => { const r = hidden('Aaravs handstand improved'); expect(r.text).toBe('Child D\'s handstand improved'); expect(r.d.show(r.text, l => r.d.name(l))).toBe('Aarav\'s handstand improved'); });
  test('मीरा अय्यर is Mira Iyer', () => { expect(hidden('मीरा अय्यर ने सुना').ids).toEqual([['mira2']]); });
  test('one letter away from a child is not that child: asked', () => { const r = hidden('Rohan was fast.'); expect(r.ids).toEqual([[]]); expect(r.d.who(r.h.labels[0])?.unknown).toBe('Rohan'); });
  test('other people the app names are hidden as well', () => { expect(hidden('then priya and kunal came', CLASS, ['Priya Nair', 'Kunal']).text).not.toMatch(/priya|kunal/i); });
  test('telephone numbers and mail addresses stay here', () => { expect(hidden('Call +91 90000 12345 or a.b@example.test about 12 cones').text).toBe('Call a number or an address about 12 cones'); });
  test('the words "Child A" said by the coach are nobody', () => { const r = hidden('The card says Child A on it'); expect(r.h.labels).toEqual([]); expect(r.text).toBe('The card says kid A on it'); });
  test('more than 26 children', () => { const many = Array.from({ length: 60 }, (_, i) => kid(`k${i}`, `${'BDFGJKLMNPRSTV'[i % 14]}${'aiuoe'[Math.floor(i / 14)]}ndorin`)); const d = disguise(many, []), labels = many.map(k => d.hide(k.names[0]).text); expect(new Set(labels).size).toBe(60); expect(labels[59]).toMatch(/^Child [A-Z]{2}$/); });
  test('the app’s own rule for names finds no child in what goes out', () => {
    const names = CLASS.flatMap(c => c.names);
    for (const said of ['Mira Shah and Rehan played, aarav watched', 'रेहान और आरव ने मिलकर खेला', 'Golu ko help chahiye, Mira ne kiya', 'Aarav’s cartwheel. REHAN too']) expect(namesIn(hidden(said).text, names).certain, said).toBe(false);
  });
});

describe('and names again', () => {
  test('a place in what was sent is found in the coach’s own words', () => {
    const said = 'First, Mira Iyer was calm. Then Aarav’s jump was high.', { h } = hidden(said), at = h.text.indexOf('Child B was calm'); const [from, to] = h.back(at, at + 'Child B was calm'.length); expect(said.slice(from, to)).toBe('Mira Iyer was calm');
    const j = h.text.indexOf('jump'); expect(said.slice(...h.back(j, j + 4))).toBe('jump');
  });
  test('labels are put back; one nobody has gives nothing', () => {
    const { d } = hidden('Rehan and Mira and Kiyan was there');
    expect(d.show('Give Child C a turn', l => d.name(l))).toBe('Give Rehan a turn'); expect(d.name('Child A')).toBe('Mira Shah'); expect(d.name('Child ZZ')).toBeNull(); expect(d.labelsIn('Child C and Child Q')).toEqual(['Child C', 'Child Q']);
  });
});
