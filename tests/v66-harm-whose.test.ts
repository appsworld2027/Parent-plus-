// P378, 29 Dec 2026: harm that names somebody is always asked whose it is, and harm the app did not hear as harm. Invented names only.
import { expect, it } from 'vitest';
import { fromAnswer, kindOf, safetyOfText, sortWords, type SortContext } from '../src/v6/review/sort';
import { safetyOf } from '../supabase/functions/_shared/review/safe';
import { prepareSort } from '../supabase/functions/_shared/review/sort';

const kid = (name: string) => ({ id: name, name }), here = ['Rehan Khan', 'Asha Rao'], away = ['Aarav Patil', 'Zoya Ali', 'Meera Das'];
const ctx: SortContext = { children: here.map(kid), everyone: away.map(kid), activities: [], skills: [], way: 'said' };
const server = (words: string) => prepareSort({ academy: '00000000-0000-4000-8000-000000000001', words, way: 'said', children: here.map(n => ({ id: n, names: [n] })), others: away, activities: [], skills: [] }).check({ lines: [], ideas: [] })!;

it.each(['Aarav and Zoya were fighting.', 'Aarav hit Zoya.', 'आरव ने ज़ोया को मारा।', 'Zoya ne Aarav ko dhakka diya.', 'Meera pushed Zoya and she cried.', 'Aarav bit Zoya and Meera.', 'Farhan hit Zubin.'])('two children, both of another class: asked, never under the class: %s', w => {
  for (const l of [...sortWords(w, ctx), ...fromAnswer(server(w), w, ctx).lines]) { expect(l.safety, w).not.toBeNull(); expect(l.section).toBe('student'); expect(kindOf(l)).toBe('ask'); expect(l.unknown).toBe(true); expect(l.said).toBeTruthy(); expect(l.on).toBe(false); expect(l.student).toBeNull(); }
});
it('on the page of a child of this class the two others are classmates', () => { for (const l of sortWords('Aarav hit Zoya.', ctx)) { expect(l.whose?.['']).toBeTruthy(); expect(l.whose?.['']).not.toMatch(/Aarav|Zoya/); } });
it('harm with nobody named stays under the class', () => { for (const l of sortWords('Two boys fought.', ctx)) expect([l.section, l.safety]).toEqual(['class', 'harm']); });

it.each(['रेहान आरव से लड़ा।', 'आशा ज़ोया से लड़ी।', 'Rehan Aarav se lada.', 'Asha Zoya se ladi.',
  // Gujarati: hit, punched, pushed, slapped, kicked, bit, fought, scolded.
  'રેહાને આરવને માર્યો.', 'રેહાને આરવને મુક્કો માર્યો.', 'રેહાને આરવને ધક્કો માર્યો.', 'આરવે આશાને લાફો માર્યો.', 'રેહાને આરવને લાત મારી.', 'રેહાન આરવને મારે છે.', 'રેહાને આરવને બચકું ભર્યું.', 'રેહાન અને આરવ ઝઘડ્યા.', 'રેહાન આરવ સાથે લડ્યો.', 'આરવને થપ્પડ પડી.', 'Rehane Aarav ne maryo.', 'Rehane Aarav ne mukko maryo.', 'Rehane Aarav ne dhakko maryo.',
  // Gujarati: crying, afraid, hurt, bleeding, fell.
  'રેહાન રડતો હતો.', 'આશા રડતી હતી.', 'રેહાન રડ્યો.', 'રેહાન રડી પડ્યો.', 'આશા ડરી ગઈ.', 'રેહાનને વાગ્યું.', 'રેહાનને પગમાં વાગ્યું.', 'રેહાનને ઈજા થઈ.', 'રેહાન પડી ગયો.', 'રેહાનને લોહી નીકળ્યું.', 'Rehan radto hato.', 'Asha radti hati.', 'Rehan ne vagyu.',
  // A child used as a target.
  'Rehan used Aarav as a punching bag.', 'Rehan used him as a target.', 'Rehan practised kicks on Aarav.', 'Rehan practised kicks on aarav.', 'Rehan practised his front kicks on Zoya today.', 'Rehan tried a choke hold on Aarav.', 'Rehan did his kicks on another child.', 'Rehan ne Aarav par kick ki practice ki.', 'रेहान ने आरव पर किक की प्रैक्टिस की।',
  // Wanting to die, or to hurt oneself.
  'Aarav said he wants to die.', 'Asha said she does not want to live.', 'Rehan wants to kill himself.', 'Rehan hurts himself at home.', 'Asha cuts herself.', 'Rehan wished he was dead.', 'Aarav ne kaha woh marna chahta hai.', 'आरव ने कहा वह मरना चाहता है।', 'Asha ne kaha main mar jaungi.', 'आशा ने कहा मैं मर जाऊँगी।', 'Rehan jeena nahi chahta.', 'આરવે કહ્યું મારે મરી જવું છે.'])('harm is heard as harm: %s', w => { expect(safetyOf(w)).not.toBeNull(); });

it.each(['रेहान एक अच्छा लड़का है।', 'एक लड़की ने गाना गाया।', 'Ek ladki ne gaana gaya.', 'રેહાને બોલને લાત મારી.', 'રેહાને ગોલ માર્યો.', 'રેહાને સરસ કિક મારી.', 'મારી પાસે સમય નથી.', 'મારા ક્લાસમાં બધા ખુશ હતા.', 'રેહાને સરસ ગાયું.', 'ઘંટડી વાગી.', 'આશાને મજા પડી.', 'રેહાનને તાલ ની ખબર પડી.',
  'Rehan practised kicks on the pad.', 'Rehan practised kicks on Monday.', 'Rehan practised kicks on both sides.', 'Rehan practised kicks on mats.', 'Rehan used a cone as a target.', 'Rehan used the wall as a target.', 'Rehan ne pad par kick ki practice ki.', 'रेहान ने पैड पर किक की प्रैक्टिस की।', 'Rehan ne beam par kick ki practice ki.', 'The music dies down.', 'Rehan wants to live in the hills.', 'Asha cuts paper herself.', 'Rehan ne line par kick maari.'])('no harm in it: %s', w => { expect(safetyOf(w)).toBeNull(); });

it.each(['મારે કાલે બોલ લાવવો.', 'Rehan practised kicks on Tuesday.', 'Rehan hold on tight.'])('everyday words are no harm (P393): %s', w => { expect(safetyOf(w)).toBeNull(); expect(safetyOfText(w)).toBeNull(); });
