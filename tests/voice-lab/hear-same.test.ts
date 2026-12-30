// Which words count as the same (VL-B-07, VL-D-09): short words in other letters too, and never two really different short words. Every pair is held in both directions, in tab b and in tab d.
import { describe, expect, it } from 'vitest';
import { howWell } from '../../admin/voice-lab/doubt/doubts';
import { differences, measure } from '../../admin/voice-lab/hear/score';
import type { Marked } from '../../supabase/functions/_shared/voice-lab/contract';

const heard = (text: string): Marked[] => text.split(' ').map((t, i) => ({ text: t, from: i, to: i + 1, timed: 'engine', score: null, state: 'sure', reasons: [], other: null, name: null }));
/** "a=b" one pair each; every pair must give this many wrong words of one, both ways round. */
const wrongOf = (a: string, b: string) => [measure(a, b, [])!.wrong, measure(b, a, [])!.wrong, howWell(heard(b), a).wrongMissed, howWell(heard(a), b).wrongMissed, ...[differences(a, b), differences(b, a)].map(d => d.left.filter(w => !w.same).length)];
const pairs = (list: string) => list.trim().split(/\s+/).map(p => p.split('=') as [string, string]);

describe('the same word in other letters is right', () => {
  it.each(pairs(`ko=को ne=ने ka=का ki=की ki=कि ke=के se=से to=तो bhi=भी hi=ही na=ना na=न hai=है hain=हैं hain=हैँ ho=हो hui=हुई hoon=हूँ hun=हूं tha=था thi=थी the=थे ab=अब aaj=आज kal=कल sab=सब ek=एक do=दो teen=तीन jab=जब tab=तब par=पर aur=और haan=हाँ
    kya=क्या ye=ये yeh=यह ye=यह yah=यह wo=वो woh=वह vo=वह vah=वह mein=में me=में main=मैं mai=मैं ya=या hum=हम tum=तुम aap=आप is=इस us=उस un=उन jo=जो so=सो ja=जा gaya=गया gayi=गई gaye=गए aaya=आया aayi=आई naya=नया kaam=काम kam=कम
    accha=अच्छा acha=अच्छा achha=अच्छा nahi=नहीं nahin=नहीं himmat=हिम्मत baad=बाद kiya=किया kyon=क्यों kyun=क्यों bahut=बहुत girne=गिरने uski=उसकी karna=करना karke=करके chalkar=चलकर ladki=लड़की samajhna=समझना`))('Hindi %s and %s', (a, b) => { expect(wrongOf(a, b)).toEqual([0, 0, 0, 0, 0, 0]); });
  it.each(pairs(`the=द the=दी a=अ a=ए is=इज़ is=इज in=इन on=ऑन it=इट at=एट and=एंड was=वाज़ to=टू of=ऑफ he=ही she=शी we=वी go=गो no=नो up=अप so=सो my=माय her=हर his=हिज़ jump=जंप run=रन fun=फन bus=बस but=बट ball=बॉल beam=बीम team=टीम class=क्लास`))('English %s and %s', (a, b) => { expect(wrongOf(a, b)).toEqual([0, 0, 0, 0, 0, 0]); });
});
describe('really different short words stay different', () => {
  it.each(pairs(`ne=na ka=ki ka=ke ki=ke hai=hain ko=ka se=so is=in it=is he=she he=we on=in to=do ab=aap kam=kal the=they my=me
    ने=ना ने=न का=की का=के की=के कि=की है=हैं को=का से=सो काम=कम इस=उस हम=तुम ये=यह तो=दो अब=आप था=थी थी=थे वो=वह मे=मैं
    ne=ना ne=न na=ने ka=की ka=के ka=कि ki=का ki=के ke=की ke=का hai=हैं hain=है hai=हाई ko=का ka=को se=सो tha=थी thi=थे the=थी is=उस us=इस hum=तुम main=में mein=मैं kaam=कम  ab=आप aap=अब kal=काल
    ka=कह ya=यह yeh=या wo=वहाँ na=नया naya=ना ga=गया gaya=गा a=आया aaya=आ kul=कल kal=कुल tum=तम a=आ he=है she=ही in=ऑन on=इन kamal=कमला usne=उसकी karna=करने kar=करा kml=कमल chalkar=चलकरा to=दो go=को no=ने was=वह of=अब it=एट`))('%s and %s', (a, b) => { const w = wrongOf(a, b); expect(w).toEqual([1, 1, 1, 1, 1, 1]); });
});
describe('whole sentences, other letters', () => {
  it.each([
    ['aaj sab ne accha kiya hai', 'आज सब ने अच्छा किया है'], ['mira ko do baar girne ke baad himmat aayi', 'मीरा को दो बार गिरने के बाद हिम्मत आई'], ['mira ne jump kiya', 'मीरा ने जंप किया'], ['Kabir ne aaj class mein ball ko kick nahi kiya', 'कबीर ने आज क्लास में ball को kick नहीं किया'],
  ])('%s', (a, b) => { expect(wrongOf(a, b)).toEqual([0, 0, 0, 0, 0, 0]); });
  it('a wrong short word among them is still found', () => { expect(measure('mira ko do baar', 'मीरा का दो बार', [])).toMatchObject({ words: 4, wrong: 1 }); expect(measure('sab ne kiya hai', 'सब ने किया हैं', [])).toMatchObject({ wrong: 1 }); });
});
