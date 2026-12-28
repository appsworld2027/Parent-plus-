// V6.6 (10-V6.6-CHANGES 6.4 "Names"): what goes to an AI service holds "Child A", never a name; what comes back holds the names again. Invented children only.
import { describe, expect, test } from 'vitest';
import { disguise, unreadable } from '../supabase/functions/_shared/review/names';
import * as copied from '../supabase/functions/_shared/review/words';
import * as app from '../src/shared/childNames';
import { namesIn } from '../src/shared/childNames';

const kid = (id: string, ...names: string[]) => ({ id, names });
const CLASS = [kid('mira1', 'Mira Shah'), kid('mira2', 'Mira Iyer'), kid('rehan', 'Rehan Khan', 'Golu'), kid('aarav', 'Aarav Patil'), kid('joy', 'Joy Mathew'), kid('diya', 'Diya Rao')];
const hidden = (text: string, children = CLASS, others: string[] = []) => { const d = disguise(children, others), h = d.hide(text); return { d, h, text: h.text, ids: h.labels.map(l => d.who(l)?.ids ?? []) }; };

describe('names become labels', () => {
  test.each([
    ['a first name', 'Rehan was brave.', 'Child C was brave.', ['rehan']],
    ['a full name', 'Today Mira Iyer helped.', 'Today Child B helped.', ['mira2']],
    ['a nickname the app knows', 'Golu enjoyed the beam.', 'Child C enjoyed the beam.', ['rehan']],
    ['small letters', 'then rehan khan ran', 'then Child G ran', ['rehan']],
    ['with an apostrophe', 'Rehan’s balance and Aarav\'s jump', 'Child C’s balance and Child D\'s jump', ['rehan', 'aarav']],
    ['dots between the letters', 'R.e.h.a.n ran', 'Child G ran', ['rehan']],
    ['a mark nobody sees inside', 'Re\u200bhan ran', 'Child G ran', ['rehan']],
    ['a polite ending', 'rehanji bahut accha', 'Child G ji bahut accha', ['rehan']],
  ])('%s', (_what, said, sent, ids) => { const r = hidden(said); expect(r.text).toBe(sent); expect(r.ids.flat()).toEqual(ids); });

  // The speech service writes "Arav" for Aarav and "Mira" for Meera in a perfect sentence (P314, 28 Dec): hidden, and the coach is asked who it is.
  test.each([
    ['Arav landed well.', 'aarav'], ['I told arav to wait', 'aarav'], ['रेहान ने अच्छा किया', 'rehan'], ['आरवने उडी मारली', 'aarav'], ['আরভ ভালো', 'aarav'], ['રેહાન સારું', 'rehan'], ['રેહાનએ સારું કર્યું', 'rehan'], ['aaj rehaan accha khela', 'rehan'], ['ਰੇਹਾਨ ਨੇ ਖੇਡਿਆ', 'rehan'], ['ರೇಹಾನ್ ಚೆನ್ನಾಗಿ', 'rehan'], ['రేహాన్ బాగా', 'rehan'],
  ])('heard in another spelling: hidden and asked, never taken for sure: %s', (said, id) => { const r = hidden(said); expect(r.ids).toEqual([[id]]); expect(r.d.who(r.h.labels[0])).toMatchObject({ sure: false, unknown: expect.any(String) }); expect(r.text).not.toMatch(/ar+av|rehaa?n|रेहान|आरव|আরভ|રેહાન|ਰੇਹਾਨ|ರೇಹಾನ್|రేహాన్/i); });
  test('a spelling the coach has confirmed is the child', () => { const r = hidden('रेहान ने अच्छा किया', [kid('rehan', 'Rehan Khan', 'रेहान')]); expect(r.text).toBe('Child A ने अच्छा किया'); expect(r.d.who('Child A')?.sure).toBe(true); });
  test('a name on the list in Hindi letters is found in Latin ones', () => { expect(hidden('i helped meera with the beam', [kid('m', 'मीरा')]).ids).toEqual([['m']]); });
  test('one letter short or wrong, in small letters: hidden and asked', () => { const r = hidden('tanisha needs time', [kid('t', 'Tanishka Rao')]); expect(r.text).not.toMatch(/tanisha/); expect(r.d.who(r.h.labels[0])).toMatchObject({ ids: [], unknown: 'tanisha' }); });
  test.each(['zoya cried', 'i think zoya liked it', 'zoya ko maza aaya', 'ज़ोया को मज़ा आया', 'आज ज़ोया आई', 'Next time put Zoya in front', 'The game was hard for little Zoya', 'It was hard, Zoya cried less', 'Zoya Khan', 'Vihaan jumps higher now', 'Saanvi can hop', 'Zoya, Vihaan, Saanvi were late'])('a child of another class, known to the server only: hidden, and "not on your list": %s', said => {
    const r = hidden(said, CLASS, ['Zoya Shaikh', 'Vihaan Reddy', 'Saanvi Joshi']); expect(r.text).not.toMatch(/zoya|vihaan|saanvi|ज़ोया/i); expect(r.h.labels.length).toBeGreaterThan(0); expect(r.d.who(r.h.labels[0])).toMatchObject({ ids: [], sure: false }); for (const l of r.h.labels) expect(r.d.who(l)?.sure).toBe(false); });
  test('a namesake in another class makes the first name uncertain, the full name not (P314, 28 Dec 2026)', () => { const all = [...CLASS, kid('kabir', 'Kabir Shah')], r = hidden('Rehan ran. Kabir ran.', all, ['Rehan Verma', 'Kabeer Roy']); expect(r.ids).toEqual([['rehan'], ['kabir']]); expect(r.h.labels.map(l => r.d.who(l)?.sure)).toEqual([false, false]); const f = hidden('Kabir Shah ran.', all, ['Kabeer Roy']); expect(f.d.who(f.h.labels[0])?.sure).toBe(true); expect(hidden('Rehan Verma ran', CLASS, ['Rehan Verma']).ids).toEqual([[]]); });
  test('letters this rule cannot read are found out', () => { expect([unreadable('کبیر دوڑا'), unreadable('Кабир ran'), unreadable('Mira ran 3 times!'), unreadable('मीरा और മീര'), unreadable('Zoé 😀 ran')]).toEqual([true, true, false, false, false]); });
  test('ordinary words and endings are the app’s own lists', () => { for (const k of ['SMALL_WORDS', 'PLAIN_ENGLISH', 'EVERYDAY_ENGLISH', 'ORDINARY', 'ENDINGS', 'TAILS'] as const) expect(copied[k], k).toEqual(app[k]); });
  test('two Miras: the same label, and both are asked', () => { const r = hidden('Mira was shy. Mira tried again.'); expect(r.h.labels).toHaveLength(1); expect(r.ids).toEqual([['mira1', 'mira2']]); expect(r.text).not.toMatch(/mira/i); });
  test('Mira and Meera sound the same: asked, not guessed', () => { expect(hidden('Mira was shy', [kid('a', 'Mira'), kid('b', 'Meera')]).ids).toEqual([['a', 'b']]); });
  test('a family name two children share is asked', () => { expect(hidden('Shah was late', [kid('a', 'Mira Shah'), kid('b', 'Kabir Shah')]).ids).toEqual([['a', 'b']]); });
  test.each(['It was a miracle and an admirable class', 'The mirage of rehanabad is no word', 'मेरा बेटा नहीं, मेरी क्लास', 'mera class accha tha'])('a name inside another word, or a word that only looks like it, stays: %s', said => { expect(hidden(said).text).toBe(said); });
  // Decision of P314, 28 Dec 2026: the default is to hide. A word that equals or sounds like a listed name never goes out, also where it is an ordinary word; no guess about grammar lets it through. The coach's own words come back unchanged.
  test('an ordinary word that is also a listed name is hidden and comes back as it was', () => {
    for (const [said, list] of [['It was a joy to teach.', CLASS], ['usne ball diya.', CLASS], ['उसने बॉल दिया।', CLASS], ['We may do this in May. Will all come?', [kid('m', 'May Roy'), kid('w', 'Will Roy')]], ['He needs more practice', [kid('s', 'Tanvi More')]]] as const) {
      const r = hidden(said, [...list]); expect(r.h.labels.length, said).toBeGreaterThan(0); expect(r.d.show(r.text, l => r.d.name(l))).toBe(said); for (const l of r.h.labels) expect(r.d.who(l), said).toMatchObject({ sure: false }); }
    expect(hidden('We may do this in May. Will all come?', [kid('m', 'May Roy'), kid('w', 'Will Roy')]).text).not.toMatch(/may|will/i); expect(hidden('Joy was happy, then Joy ran.').d.who('Child E')?.sure).toBe(true);
  });
  test('one Hindi spelling on the list does not make English words sound like names', () => { const list = [kid('v', 'Tanvi Verma'), kid('p', 'Neel Pant'), kid('a', 'आशा'), kid('t', 'तारा')]; for (const said of ['The warm up took too long', 'Paint colours were mixed well', 'Threw the ball underarm', 'maine sikhaya']) expect(hidden(said, list).text).toBe(said); });
  // P351, 15032: Tamil has one letter for k and g, t and d, p and b, writes h mostly as k, and puts a vowel into "pr".
  test.each(['கபீர் பாடினான்', 'திவ்யா பாடினாள்', 'கோபால் பாடினான்', 'பாலா ஓடினான்', 'பிரியா பாடினாள்', 'ரோகன் ஓடினான்', 'ரெஹான் ஓடினான்', 'ஆதித்யா பாடினான்', 'கபீருக்கு உதவி தேவை', 'கபீரின் பந்து', 'மீரா கபீர் உடன் விளையாடினாள்', 'ஜோதி பாடினாள்'])('a name in Tamil letters is hidden and asked: %s', said => {
    const list = ['Kabir Menon', 'Divya Rao', 'Gopal Nair', 'Bala Iyer', 'Priya Das', 'Rohan Shah', 'Rehan Khan', 'Aditya Sen', 'Meera Pillai', 'Jyoti Bose'].map(n => kid(n, n)), r = hidden(said, list); expect(r.text).not.toMatch(/கபீ|திவ்|கோபா|பாலா|பிரி|ரோக|ரெஹா|ஆதி|மீரா|ஜோதி/); for (const l of r.h.labels) expect(r.d.who(l)?.sure).toBe(false); });
  test('Tamil without a name stays as it is', () => { for (const said of ['இன்று வகுப்பு நன்றாக இருந்தது', 'அனைவரும் நன்றாக விளையாடினார்கள்']) expect(hidden(said, [kid('k', 'Kabir Menon'), kid('d', 'Divya Rao'), kid('g', 'Gopal Nair')]).text).toBe(said); });
  test('a hidden word that is only a word is known as one, so that nobody takes it for a child', () => { const r = hidden('Rehan needs more practice', [...CLASS, kid('s', 'Tanvi More')]); expect(r.h.labels.map(l => r.d.who(l)?.word)).toEqual([false, true]); });
  describe('generated: no listed name leaves in any spelling, script, place or ending', () => {
    const LIST: [string, string[]][] = [['Asha Pillai', ['asha', 'aasha', 'आशा', 'આશા', 'ashaa']], ['Aasha Rao', ['asha', 'aasha', 'आशा']], ['Diya Rao', ['diya', 'deeya', 'dia', 'दिया', 'diyaa']], ['Deeya Sen', ['diya', 'deeya', 'दिया']], ['Taara Bose', ['tara', 'taara', 'तारा']], ['Khushee Verma', ['khushi', 'khushee', 'खुशी', 'verma', 'वर्मा']], ['Joy Dsouza', ['joy', 'dsouza']], ['Will Roy', ['will', 'roy']], ['May Shah', ['may', 'shah', 'शाह']], ['Kiya Jain', ['kiya', 'keeya', 'किया', 'jain']], ['Raj More', ['raj', 'raaj', 'राज', 'more']], ['आशा पिल्लई', ['asha', 'aasha', 'आशा']], ['राज नायर', ['raj', 'राज', 'nayar']], ['Rehan Khan', ['rehan', 'rehaan', 'रेहान', 'રેહાન']], ['Mira Iyer', ['mira', 'meera', 'मीरा', 'মীরা', 'iyer']], ['Sai Patil', ['sai', 'साई', 'patil', 'पाटील']]];
    const PLACES = ['@', '@ bravely climbed', 'well done @', 'Everyone clapped for one @.', 'I had to phone @', 'the @ team', 'a @ moment', 'we saw @ and the others', 'usne @ ko bulaya', 'aaj @ aayi', '@!!!', '"@"', 'mats,@,cones', '#@', 'with @-like care'], ENDS = ['', 'ko', 'ne', 'ka', 'ki', 'ke', 'se', '\'s', '’s', 's'], HINDI_ENDS = ['', 'ने', 'को', 'ला', 'चा'];
    test.each(LIST)('%s', (name, forms) => {
      const d = disguise([kid('x', name), kid('y', 'Zubin Tak')]);
      for (const form of forms) for (const place of PLACES) for (const end of /[a-z]/.test(form) ? ENDS : HINDI_ENDS) for (const cased of new Set([form, form[0].toUpperCase() + form.slice(1), form.toUpperCase()])) {
        const said = place.replace('@', cased + end), out = d.hide(said).text; if (new RegExp(`(?<![\\p{L}\\p{M}])${cased}(?:${end.replace(/[’']/, '.')})?(?![\\p{L}\\p{M}])`, 'u').test(out.replace(/Child [A-Z]+/g, '·'))) throw new Error(`${name}: "${said}" went out as "${out}"`);
      }
    });
  });
  // P351, P344, P361: in doubt the name of a listed child is hidden, also where it may be the word. Then the coach is asked.
  test.each(['आशा और रेहान खेले', 'आशा आज खुश थी', 'आज आशा अच्छी थी', 'Aarav aur asha khele', 'We had fun with asha.', 'I told joy to wait.', 'Asha really enjoyed the rope', 'Khushi bravely climbed', 'आशा बहुत खुश थी', 'Khushi Verma ran', 'Diya can hop', 'Tara can hop now', 'Grace can hop', 'Khushi Diya and Tara ran', 'i helped khushi', 'aaj khushi aayi', 'raj aaj accha khela', 'रोशनी दौड़ी', 'मुस्कान कूदी', 'आज दिशा बहुत खुश थी', 'आज तारा आई', 'diya aaj aayi', 'Asha never stops'])('a listed child whose name is also a word is hidden: %s', said => {
    const list = ['Asha Pillai', 'Joy Dsouza', 'Rehan Khan', 'Aarav Mehta', 'Khushi Verma', 'Diya Rao', 'Tara Bose', 'Grace D', 'Raj T', 'Roshni Das', 'Muskan Ali', 'Disha Rao'].map((n, i) => kid(`k${i}`, n)); expect(hidden(said, list).text).not.toMatch(/\b(?:asha|joy|rehan|aarav|khushi|verma|diya|tara|grace|raj)\b|आशा|रेहान|रोशनी|मुस्कान|दिशा|तारा/i); });
  test('where it may be the word, the coach is asked', () => { const r = hidden('I told joy to wait.'); expect(r.d.who(r.h.labels[0])).toMatchObject({ ids: ['joy'], sure: false }); });
  test('a name inside an activity is hidden there and in the words, in small letters too', () => { const d = disguise([kid('a', 'Ananya Deshpande')], [], ['ananya\'s birthday relay', 'Rehan beam']); expect(d.hide('ananya\'s birthday relay').text).not.toMatch(/ananya/); expect(d.hide('well done ananya').text).not.toMatch(/ananya/); expect(hidden('I asked rehan to wait.', CLASS).text).not.toMatch(/rehan/); });
  test.each(['ananya07 ran', 'ana\u2066nya ran', 'an\u202Aanya ran', 'Ananya_1 ran'])('figures and marks written into a name: %s', said => { expect(hidden(said, [kid('a', 'Ananya Deshpande')]).text).toMatch(/^Child [A-Z]/); });
  test('links go out as "an address", also without http', () => { expect(hidden('see bit.ly/3xYz and www.example.test/a').text).toBe('see an address and an address'); });
  test('a name that is not on the list goes out as a label too, and is known as unknown', () => {
    const r = hidden('Kiyan was unsure. We asked Zoya to help.'); expect(r.text).not.toMatch(/kiyan|zoya/i); expect(r.h.labels.map(l => r.d.who(l)?.unknown)).toEqual(['Kiyan', 'Zoya']);
    expect(hidden('Everyone was calm. Today was good. Balance was hard. On Monday we play Football.').text).toBe('Everyone was calm. Today was good. Balance was hard. On Monday we play Football.');
  });
  test.each([['in Hindi, before ने', 'काव्या ने मदद की', /काव्या/], ['the same in Latin letters', 'kavya ne madad ki', /kavya/], ['beside a child', 'Sam and Rehan paired up', /Sam/], ['in a list', 'Rehan, Priya and Aarav built a tower', /Priya/]])('a name that is not on the list, %s', (_w, said, name) => { const r = hidden(said); expect(r.text).not.toMatch(name); expect(r.h.labels.some(l => r.d.who(l)?.unknown)).toBe(true); });
  test.each(['बच्चों ने मिलकर खेला', 'सब ने गाया', 'दोनों ने इंतज़ार किया', 'bachchon ne khela', 'Purple was the favourite', 'Jumping and clapping was fun', 'किसी ने नहीं सुना'])('ordinary words stay: %s', said => { expect(hidden(said).text).toBe(said); });
  test('a grown-up with a child’s family name is not the child', () => { for (const t of ['Mr. Rao', 'Mrs Rao', 'Dr. Rao']) { const r = hidden(`${t} came by`); expect(r.text).not.toMatch(/Rao/); expect(r.ids).toEqual([[]]); } });
  test('an s written straight onto the name', () => { const r = hidden('Aaravs handstand improved'); expect(r.text).toBe('Child G\'s handstand improved'); expect(r.d.show(r.text, l => r.d.name(l))).toBe('Aarav\'s handstand improved'); });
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

describe('the last round of P314, 28 Dec 2026', () => {
  const one = (name: string, said: string, others: string[] = []) => { const d = disguise([kid('x', name)], others), h = d.hide(said); return { text: h.text, who: h.labels.map(l => d.who(l)!) }; };
  test.each([['ओम राव', 'Om was great today', /\bOm\b/], ['Om Rao', 'ओम अच्छा था', /ओम/], ['आदित्य', 'Aditya ran', /Aditya/], ['Aditya', 'आदित्य दौड़ा', /आदित्य/], ['Shaurya', 'शौर्य दौड़ा', /शौर्य/], ['शौर्य', 'Shaurya ran', /Shaurya/], ['Myra', 'मायरा आई', /मायरा/], ['मायरा', 'Myra came', /Myra/], ['Rose', 'रोज़ ने गाया', /रोज़/], ['Lakshmi', 'Laxmi sang', /Laxmi/], ['Laxmi', 'Lakshmi sang', /Lakshmi/], ['Laxmi', 'लक्ष्मी ने गाया', /लक्ष्मी/],
    ['Aarav', 'arev was calm', /arev/i], ['Asha', 'ashajiko ball do', /asha/i], ['Asha', 'ashamein himmat hai', /asha/i], ['Asha', 'ashakoo ball do', /asha/i], ['आशा', 'आशाजीको गेंद दो', /आशा/], ['Asha', 'आशाजीको गेंद दो', /आशा/]])('%s is listed: "%s" does not go out with the name', (name, said, gone) => { expect(one(name, said).text).not.toMatch(gone); });
  test.each([['Verma', 'वार्म अप किया'], ['Mira', 'Rehan ne ball ko kick maara']])('%s is listed: "%s" stays readable', (name, said) => { expect(one(name, said).text).toMatch(/वार्म|maara/); });
  test.each([['Diya Rao', 'उसने पूरा कर दिया'], ['Diya Rao', 'usne pura kar diya'], ['Joy', 'they jumped with joy'], ['Hope', 'I hope it rains']])('%s: "%s" is never taken for the child', (name, said) => { expect(one(name, said).who.filter(w => w.sure)).toEqual([]); });
  test('the rest of the academy is hidden by its spelling, in both scripts and with endings, not by sound', () => {
    for (const said of ['Kunal came', 'kunalko ball do', 'कुणाल आया', 'कुनाल को दो']) expect(one('Rehan', said, ['Kunal']).text, said).not.toMatch(/kunal|कु/i);
    expect(one('Rehan', 'Ten more rolls and a base', ['Mira', 'Basu', 'Raul']).text).toBe('Ten more rolls and a base');
  });
  test('an answer may say "joy"', () => { const d = disguise([kid('j', 'Joy')]); expect(d.strays('Jumped with joy')).toBe(false); expect(d.strays('Joy jumped')).toBe(true); });
});
