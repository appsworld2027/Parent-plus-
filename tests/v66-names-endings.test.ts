// P385, 29 Dec 2026: no wrong child in Hindi and Gujarati. Invented names only. No native speaker has read these sentences or the word lists behind them.
import { expect, it } from 'vitest';
import { kindOf, sortWords, type SortContext } from '../src/v6/review/sort';

const KIDS = { diya: 'Diya Rao', joy: 'Joy Mathew', zoya: 'Zoya Khan', kabir: 'Kabir Sen', aarav: 'Aarav Patil', tanvi: 'Tanvi Shah', rehan: 'Rehan Khan', mira: 'Mira Shah' };
const ctx = (ids = Object.keys(KIDS)): SortContext => ({ children: ids.map(id => ({ id, name: KIDS[id as keyof typeof KIDS] })), everyone: [], activities: [], skills: [], way: 'said' });
const sort = (w: string, ids?: string[]) => sortWords(w, ctx(ids));

it.each(['રેયો', 'રએયો હતો.', 'આજે રએયો સારું રમ્યો.', 'કબીર રેયો અને ખુશ હતો.'])('a misheard verb is never put on a child for its surname: %s', w => { for (const l of sort(w)) expect(l.student).not.toBe('diya'); });
it.each(['जोई ने अच्छा किया।', 'जोई बहुत अच्छी थी।'])('"जोई" may be Zoya or Joy: both are asked: %s', w => { const [l] = sort(w); expect(kindOf(l)).toBe('ask'); expect(l.student).toBeNull(); expect([...l.ask].sort()).toEqual(['joy', 'zoya']); });
it.each(['જોઈએ', 'તમને મદદ જોઈએ.', 'બધાએ બોલ જોયો.', 'બોલ જોઈને કૂદ્યા.'])('"needs" and "saw" in Gujarati are not Joy: %s', w => { for (const l of sort(w)) { expect(l.student).toBeNull(); expect(l.ask).not.toContain('joy'); } });
it.each([['जॉय ने अच्छा किया।', 'joy'], ['जोय ने अच्छा किया।', 'joy'], ['ज़ोया ने अच्छा किया।', 'zoya'], ['मीरा ने अच्छा किया।', 'mira'], ['ઝોયાએ સરસ રમ્યું.', 'zoya'], ['दिया ने अच्छा किया।', 'diya']])('a name written in full still finds the child, marked: %s', (w, id) => { const [l] = sort(w); expect([l.student, l.guess]).toEqual([id, true]); });

it.each([['કબીરે સરસ રમ્યું.', 'kabir'], ['રેહાને બોલ પકડ્યો.', 'rehan'], ['આરવે બોલ પકડ્યો.', 'aarav']])('the ending -એ on a name in Gujarati letters: that child, marked: %s', (w, id) => { const [l] = sort(w); expect([l.student, l.guess]).toEqual([id, true]); });
it.each([['આર્વે બોલ પકડ્યો.', 'aarav'], ['तमवी ने गाना गाया।', 'tanvi'], ['आरवे બોલ પકડ્યો.', 'aarav'], ['તમવીને મદદ જોઈએ.', 'tanvi']])('misheard, with an ending: that child is offered, not guessed: %s', (w, id) => { const all = sort(w); expect(all).toHaveLength(1); expect(kindOf(all[0])).toBe('ask'); expect(all[0].student).toBeNull(); expect(all[0].ask).toEqual([id]); });
it.each(['સવારે બધા આવ્યા.', 'બધાએ સાથે ગીત ગાયું.', 'ઘરે જઈને રમો.', 'બોલ હાથે પકડ્યો.', 'અંતે બધા ખુશ હતા.', 'રમીને મજા આવી.', 'બાળકોએ દોરડું કૂદ્યું.', 'बच्चे आगे बढ़े।', 'सबने अच्छे से खेला।', 'भाज्या खाणे गरजेचे आहे.', 'रंग मिलाने में मदद चाहिए।'])('an ordinary word with such an ending is no child: %s', w => { for (const l of sort(w)) expect([l.student, kindOf(l)]).toEqual([null, 'line']); });

it.each(['मैंने नियम समझाने में बहुत समय लगा दिया।', 'मैंने आज नया खेल सिखाया।', 'मुझे कम बोलना चाहिए।', 'Maine aaj zyada samjhaya.', 'મેં આજે વધારે સમય લીધો.'])('what the coach says about themself stands under You: %s', w => { expect(sort(w).map(l => [l.section, l.student, kindOf(l)])).toEqual([['you', null, 'line']]); });
it.each(['अगली बार हम कूदेंगे।', 'अगली क्लास में गेंद लाएँगे।', 'मैं अगली बार छोटा उदाहरण दूँगा।', 'Agli baar rassi lana hai.', 'આગલી વખતે બોલ લાવીશું.', 'આવતા અઠવાડિયે બોલ લાવીશું.'])('a plan stands under Next class: %s', w => { expect(sort(w).map(l => [l.section, l.student])).toEqual([['next', null]]); });
it('a child in such a sentence keeps it, and harm is never the coach\'s own line', () => {
  expect(sort('मैंने मीरा की मदद की।')[0].student).toBe('mira'); expect(sort('मैंने एक बच्चे को मारा।')[0]).toMatchObject({ safety: 'harm' }); expect(sort('मैंने एक बच्चे को मारा।')[0].section).not.toBe('you');
});
