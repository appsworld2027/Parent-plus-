// "For the first time" is a first success by itself (docs/product/class-listener/CONTRACT.md, decision 27c): without a verb from the closed list, only for a child of the list, "you" or a named skill, and in doubt there is no line. Invented names and sentences; adults only.
import { describe, expect, it } from 'vitest';
import { summarise } from '../../../listener/summary';
import { heard, info, noGate } from './support';

type Said = Parameters<typeof heard>;
const run = (...said: Said) => summarise(info(), heard(...said), 'rules', noGate.gate), firsts = async (...said: Said) => (await run(...said)).lines.filter(l => l.important === 'first-success').map(l => [l.child, l.quote]);

describe('a first time that was done', () => {
  it.each([
    'first time you stopped it dead', 'kabir stopped the ball for the first time', 'the first time you really kept your back straight', 'zoya ne pehli baar poori baat boli', 'pehli baar mira ne sabke saamne poora gaana gaaya',
    'tumne pehli baar sabke saamne akele gaaya', 'ज़ोया ने पहली बार पूरी बात बोली', 'पहली बार तुमने सबके सामने गाया', 'ab dekho rehan khada hai pehli baar bina deewar ke', 'mira first time without support', 'rehan you floated for the first time', 'kabir pehli baar das second tik gaye', 'anaya ne poora ek minute bola pehli baar everybody clap', 'pehli baar poora cartwheel',
  ])('%s', async say => { expect(await firsts(say)).toEqual([[null, say]]); });
  it('the name only by the rules that stand: every word of it is closed', async () => { expect(await firsts('zoya ne pehli baar cartwheel')).toEqual([['Zoya', 'zoya ne pehli baar cartwheel']]); });
});
describe('no first success', () => {
  it.each<[string, string[]]>([
    ['the speaker', ['first time i stopped it mira', 'my first time with a cartwheel', 'main pehli baar cartwheel dikhati hoon', 'मैं पहली बार कार्टव्हील दिखाती हूँ', 'maine pehli baar cartwheel dekha', 'arre wah pehli baar itna ho gaya mujhe to laga tha der lagegi']],
    ['seen or heard', ['zoya ne pehli baar cartwheel dekha', 'mira watched the cartwheel for the first time', 'you heard the song for the first time']],
    ['arrived or new', ['mira ne pehli baar class join ki', 'you joined us for the first time', 'kabir pehli baar aaya hai', 'mira came here for the first time', "it is mira's first time on the balance beam", 'first time on the beam mira', 'first time for zoya']],
    ['noise, trouble, hardship', ['mira ne pehli baar shor kiya', 'first time you forgot the steps', 'kabir ne pehli baar jhooth bola', 'zoya missed the catch for the first time', 'rehan pehli baar bhool gaya', 'mira first time without your bottle']],
    ['still to come', ['zoya pehli baar cartwheel karegi', 'ज़ोया पहली बार कार्टव्हील करेगी', 'pehli baar zor se gaayenge', 'mira will jump for the first time', 'tum pehli baar gaaoge', 'pehli baar dheere se cartwheel', 'mira pehli baar dheere chalo', 'kabir pehli baar haath uthao']],
    ['more than one time', ['first time you stopped it second time you did not', 'pehli baar zor se jump aur doosri baar dheere']],
    ['better then, or only its turn', ['you danced better the first time', 'the first time you jumped was better', 'first time balance beam', 'pehli baar jump phir catch', 'you ran away for the first time']],
    ['at the first go', ['mira ne pehli baar mein poora gaaya', 'zoya stopped it at the first time']],
    ['somebody else', ['papa ne pehli baar cartwheel kiya', 'sunil ne pehli baar poora catch', 'mira told him the first time', 'mira ke bhai ne pehli baar gaaya', 'mira and kabir stopped it for the first time', 'mira ko pehli baar sunil ne roka']],
    ['wished, pretended, asked, denied', ['agar tumne pehli baar roka', 'maybe you stopped it for the first time', 'pretend you jumped for the first time', 'kya zoya ne pehli baar gaaya', 'zoya ne pehli baar nahi gaaya', 'you almost stopped it for the first time', 'try to stop it for the first time mira', 'last time you stopped it for the first time']],
    ['nobody and nothing named', ['pehli baar', 'first time', 'tum pehli baar ho', 'mira pehli baar', 'pehli baar bahut accha']],
  ])('%s', async (_why, says) => { for (const say of says) expect(await firsts(say), say).toEqual([]); });
  it('taken back in the next breath, and by the very next words after a silence', async () => {
    const SAY = 'zoya ne pehli baar poori baat boli'; expect(await firsts(SAY, { say: 'nahi nahi woh nahi tha', soon: 1 })).toEqual([]); expect(await firsts(SAY, { say: 'nahi baat nahi sirf ek line', soon: 15 })).toEqual([]);
    expect(await firsts(SAY, { say: 'chalo water break', soon: 5 }, { say: 'nahi baat nahi sirf ek line', soon: 8 })).toHaveLength(1); expect(await firsts(SAY, { say: 'nahi kabir idhar aao', soon: 15 })).toHaveLength(1);
  });
});
