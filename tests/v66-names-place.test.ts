// P406, 29 Dec 2026 (P400 on #961, round two): the place in the sentence says whether a word is a person, not the look of the word and not a list of names. In doubt the line is asked about or held back. Invented names. No native speaker has read the Hindi and Gujarati.
import { expect, it } from 'vitest';
import { heldForParent, toParent } from '../src/v6/memory/rules';
import { editLine } from '../src/v6/review/draft';
import { kindOf, safetyOfText, sortWords } from '../src/v6/review/sort';

const kid = (name: string) => ({ id: name.split(' ')[0], name });
const sort = (w: string, names: string[]) => sortWords(w, { children: names.map(kid), everyone: [], activities: [], skills: [], way: 'said' });
/** Harm is heard, nobody is ticked where another person is in it, and no line may start a message to a parent. */
const kept = (w: string, names: string[]) => { const all = sort(w, names); expect(all.some(l => l.safety), w).toBe(true); for (const l of all) if (l.student) expect(toParent([{ body: l.text, safety: l.safety } as never], names.map(kid), l.student), w).toEqual([]); };
const goes = (body: string) => toParent([{ body, safety: null } as never], [kid('Rehan Khan')], 'Rehan').length > 0;

it.each(['Uday', 'Hriday', 'Abhyuday', 'Sooryoday'])('a child called %s is no day of the week', name => {
  const lines = sort('Rehan was late.', ['Rehan Shah', `${name} Rao`]);
  for (const to of [`Rehan kicked the ball at ${name}.`, `Rehan threw a stone at ${name}.`]) {
    expect(safetyOfText(to), to).toBe('harm');
    const [line] = editLine(lines as never, lines[0].id, to) as unknown as typeof lines; expect(line.safety, to).toBe('harm');
  }
  for (const w of [`Practised kicks on ${name}.`, `${name} was crying.`, `${name.toLowerCase()} was crying.`]) { const all = sort(w, ['Rehan Shah', 'Mira Sen']); expect(all.some(l => l.safety), w).toBe(true); expect(all.every(l => kindOf(l) === 'ask'), w).toBe(true); }
});
it.each(['Practised kicks on Tuesday.', 'We kicked the ball at Sunday practice.', 'Practised kicks on Saturdays.', 'Did kicks on Friday.'])('the seven days are days: %s', w => { expect(safetyOfText(w)).toBeNull(); expect(sort(w, ['Rehan Shah']).map(l => l.safety)).toEqual([null]); });

it.each(['મીરાને પપ્પા રોજ મારે છે.', 'મીરાને તેના કાકા ઘરે મારે છે.', 'મીરા કહે છે કે ભાઈ મારે છે.', 'પપ્પા મારે છે.', 'કોચ મારે છે.', 'મીરાને પપ્પા રોજ મારે છે', 'પપ્પા રોજ મારે છે અને મીરા રડે છે.'])('"he hits", wherever the child stands: %s', w => kept(w, ['Mira Sen', 'Rehan Shah']));
it.each(['મારે કાલે બોલ લાવવો.', 'આજે મારે બોલ લાવવો છે.', 'મારે વધુ સમય આપવો છે.'])('"I must" is no blow: %s', w => expect(sort(w, ['Mira Sen']).map(l => l.safety)).toEqual([null]));

it.each(['naved', 'khaled', 'waheed', 'rashed', 'hamed', 'majed', 'saeed', 'javed', 'maqsooed', 'obaed', 'tejas', 'manas', 'kelly', 'sterling'])('the ending of a name is no proof that it is a word: %s was crying', w => { for (const t of [`${w} was crying.`, `Rehan hit ${w}.`]) { const all = sort(t, ['Rehan Shah', 'Mira Sen']); expect(all.some(l => l.safety), t).toBe(true); expect(all.every(l => kindOf(l) === 'ask'), t).toBe(true); } });
it.each(['Kicked and cried.', 'She was hurt and bruised.', 'He was pushed and tripped.'])('a deed is nobody: %s', w => expect(sort(w, ['Rehan Shah', 'Mira Sen']).some(l => l.unknown)).toBe(false));

const ON_THE_LIST: [string, string][] = [['samman', 'सम्मान'], ['niyam', 'नियम'], ['akshar', 'अक्षर'], ['geet', 'गीत'], ['laya', 'लया'], ['josh', 'जोश'], ['yog', 'योग'], ['shabd', 'शब्द'], ['phool', 'फूल'], ['pyar', 'प्यार'], ['taal', 'ताल'], ['naav', 'नाव'], ['mehnat', 'मेहनत'], ['asan', 'आसन'], ['madad', 'मदद']];
it.each(ON_THE_LIST)('%s: a word of a class is a person where only a person stands', (small, hindi) => {
  for (const n of [small, small[0].toUpperCase() + small.slice(1)]) for (const f of ['helped N', 'Sat beside N', 'Threw the ball to N', 'Shared crayons with N', 'played with N', 'Learned from N', 'Waited for N', 'Was kind to N', 'N ke saath khela', 'ne N ko ball di', 'ne N ki madad ki', 'N ke paas baitha', 'ne N se baat ki', 'aur N ne accha kiya']) expect(goes(f.replace('N', n)), f.replace('N', n)).toBe(false);
  for (const f of ['N के साथ खेला', 'ने N को गेंद दी', 'ने N की मदद की', 'N के पास बैठा', 'ने N से बात की', 'और N ने अच्छा किया']) expect(goes(f.replace('N', hindi)), f.replace('N', hindi)).toBe(false);
});
it.each(['गेंद के साथ खेला', 'दोस्त के साथ खेला', 'सबके साथ खेला', 'गेंद को पकड़ा', 'मेहनत से खेला', 'gend ke saath khela', 'dost ko gend di', 'teacher se baat ki', 'taal se naacha', 'Threw the ball to the coach', 'Helped with the cleanup', 'Asked for help', 'Waited for help', 'Went from yoga to music'])('and stays a word where a thing stands: %s', body => expect(goes(body)).toBe(true));

/* Since P432 a line goes on its own only when every word is accounted for. पालन is on no list, and ताल is Taal as well: the coach is asked, and sees the word. They went on their own before. */
it.each([['नियम का पालन किया', 'पालन'], ['ताल से नाचा', 'ताल']])('held, and the coach is asked about the word: %s', (body, word) => { expect(goes(body)).toBe(false); expect(heldForParent([{ body, safety: null } as never], [{ id: 'r', name: 'Rehan Khan' }], 'r').map(h => h.word)).toEqual([word]); });
it.each(['Lada played well.', 'Marya sang well.', 'Today Lada played well.', 'Mara jumped high.'])('a name that is a blow in Hindi, where the one who does it stands: %s', w => expect(safetyOfText(w)).toBeNull());
it.each(['Lada hit Mira.', 'Marya was crying.', 'Rehan lada.', 'Rehan ne Mira ko mara.', 'Papa ne mara.', 'usne mara and Mira cried.'])('and harm stays harm: %s', w => expect(safetyOfText(w)).not.toBeNull());

it.each(['Mira fears her father at night.', 'Mira dreads going home.', 'Mira is fearful of her uncle.', 'Mira feared the older boys.', 'Mira flinched when her father came.', 'Mira trembled when he shouted.', 'Mira does not feel safe at home.', 'Mira feels unsafe with him.', 'Her uncle threatened Mira.', 'Mira has nightmares.', 'Mira was shaking with fear.', 'Mira lives in fear.',
  'मीरा को पापा से खौफ है।', 'मीरा काँप रही थी।', 'Mira ko papa se khauf hai.', 'मीरा को पापा से भय लगता है।', 'મીરા પપ્પાથી બીવે છે.', 'મીરાને ભય લાગે છે.', 'મીરા ધ્રૂજતી હતી.', 'મીરાને ઘરે રોજ માર પડે છે.', 'મીરાને માર ખાવો પડે છે.', 'Mira says papa gets angry.', 'Mira begged me not to call her father.'])('fear is heard: %s', w => kept(w, ['Mira Sen', 'Rehan Shah']));
const asked = (w: string, names: string[]) => { const all = sort(w, names); expect(all.map(l => l.student), w).toEqual(all.map(() => null)); expect(all.some(l => kindOf(l) === 'ask'), w).toBe(true); };
const ticked = (w: string, name: string, others: string[]) => expect(sort(w, [name, ...others]).map(l => l.student), w).toEqual([name]);
it.each(['રાજની બેગ સરસ હતી.', 'રાજની બોટલ નવી છે.', 'રાજની વારી હતી.'])('"Raj\'s bag was nice": Rajni cannot stand there, so Raj is not asked about: %s', w => { ticked(w, 'Raj', ['Tanvi']); asked(w, ['Rajni', 'Tanvi']); });
it.each(['રાજની સરસ રમી.', 'રાજની બેગ લાવી.', 'રાજની બેગ લઈને આવી હતી.', 'રાજની હિંમત હતી.', 'રાજની મસ્ત રમતી હતી.'])('but where Rajni can be the one who does it, it is asked: %s', w => asked(w, ['Raj', 'Tanvi']));
it.each(['મેં રાજને બોલ આપ્યો.', 'આજે મેં રાજને બોલ આપ્યો.', 'અમે રાજને મદદ કરી.'])('"I gave Raj the ball": the one who gives is named, so Raj gets it: %s', w => { ticked(w, 'Raj', ['Tanvi']); asked(w, ['Rajan', 'Tanvi']); });
it.each(['રાજને બોલ આપ્યો.', 'મેં જોયું કે રાજને બોલ આપ્યો.', 'મેં બોલ આપ્યો અને રાજને બોલ આપ્યો.'])('and without that, Rajan may have given it: %s', w => asked(w, ['Raj', 'Tanvi']));
it.each(['Mira was fearless.', 'Mira stayed safe on the mat.', 'Shook hands before the match.'])('and no fear: %s', w => expect(safetyOfText(w)).toBeNull());

it.each(["Rehan had a hold on tight around Mira's neck.", 'Rehan called Aarav stupid.', 'Rehan called her fat.', 'Mira is the punching bag at home.', 'Mira is his punching bag.'])('P393 and P400, seen beside the findings: %s', w => kept(w, ['Rehan Shah', 'Mira Sen', 'Aarav Patil']));
it.each(['Rehan hold on tight.', 'The new punching bag is at home.', 'Rehan called the ball early.'])('no harm: %s', w => expect(safetyOfText(w)).toBeNull());
it.each(['Somebody kicked at hriday.', 'Somebody threw a stone at zubin.', 'Everyone pushed and hit at ved.'])('a blow at somebody nobody listed is asked: %s', w => asked(w, ['Rehan Shah', 'Mira Sen']));

// QA-DEF-15091: the list of Hindi class words excused such a word anywhere in an English line, and so named an unlisted child to another child's parent.
it.each(['samman', 'niyam', 'shabd', 'phool'])('a child on no list who is called %s goes to no other parent, small or capital', small => {
  const body = ['copied N', 'liked N', 'saw N and waved', "liked N's drawing", 'and N did well', "N's drawing was nice"], went: string[] = [];
  for (const n of [small, small[0].toUpperCase() + small.slice(1)]) for (const f of body) {
    const b = f.replace('N', n); if (goes(b)) went.push(b);
    for (const l of sort(`Rehan ${b}.`, ['Rehan Khan'])) if (l.student && l.text.toLowerCase().includes(small) && toParent([{ body: l.text, safety: l.safety } as never], [kid('Rehan Khan')], l.student).length) went.push(`sorted: ${l.text}`);
  }
  expect(went).toEqual([]);
});
it.each(['Helped with cleanup', 'Caught the gend', 'Passed the ball', 'मेहनत से खेला'])('and a thing of the class still goes: %s', b => { expect(goes(b)).toBe(true); });
