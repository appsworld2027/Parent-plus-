// A line goes to a parent on its own only when every word in it is accounted for; anything else is shown to the coach with the word that is asked about (P432, 29 Dec 2026). All names are invented.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { heldForParent, toParent } from '../src/v6/memory/rules';
import { HINDI, BENGALI } from '../src/v6/names/everyday';
import { ENGLISH_NAMES } from '../src/shared/englishNames';
import { calledToo } from '../supabase/functions/_shared/review/names';

const K = ['Rehan Shah', 'Mira Sen', 'Tanvi Iyer'].map(name => ({ id: name.split(' ')[0], name })), note = (body: string, safety: string | null = null) => ({ body, safety }) as never;
const goes = (body: string, list = K) => toParent([note(body)], list, 'Rehan').length > 0, asked = (body: string) => heldForParent([note(body)], K, 'Rehan')[0]?.word;

describe('a word nobody accounts for is a question, in every script', () => {
  it.each(['रेहान ज़ुबिनसे तेज़ दौड़ा', 'रेहान गा रहा था जब गुरनूर भी शामिल हुआ', 'रेहान का संतुलन आज विहान जितना अच्छा था', 'जब ताल तबला बजाता रहा', 'রেহান জুবিনের সাথে খেলল', 'জুবিন ভালো খেলল', 'রেহান তারার সাথে খেলল', 'ரேஹான் ஜுபினுடன் விளையாடினான்', 'రెహాన్ జుబిన్ తో ఆడాడు',
    'Rehan passed the ball to Deep', 'Rehan waited until Lay brought the drum', 'rehan did it like zubin', 'zubin was faster today', 'Rehan ne aaj zubin jaisa khela', 'রেহান zubin er sathe khello'])('not listed: %s', l => expect(goes(l)).toBe(false));
  it.each(['মীরাকেও সাহায্য করল', 'మీరాతో ఆడాడు', 'મીરાનેય મદદ કરી', 'मीरानेभी मदद की'])('listed, with an ending on no list: %s', l => expect(goes(l)).toBe(false));
});
/** A child who is called like an everyday word: the word excuses nobody where a person can stand (P444). The lines were let through on 2b7fc7eba. */
describe('a name that is a word too is a question wherever a person can stand', () => {
  it.each(['aaj rehan aur asha dono late aaye', 'rehan bolta hai ki kiran usko khelne nahi deta', 'tiffin mein se sab kuch tara kha gaya, rehan bhookha tha', 'gave rehan the same sheet as khushi, he finished first', "Kiran, stop pulling Rehan's bag, I had to say it three times", 'the solo went to asha this time, rehan was a bit upset',
    'रंग कम थे इसलिए रेहान ने खुशी से उधार लिए', 'रेहान ने हिम्मत से किताब मांगी', 'गीत के साथ नाचा', 'मेरी ने आज अच्छा खेला', 'रोज ने गेंद पकड़ी', 'রোজ ভালো খেলেছে', 'તબલા પર રેહાન, હાર્મોનિયમ પર ખુશી, મજા આવી ગઈ', 'તબલા પર રેહાન, હાર્મોનિયમ પર તારા'])('%s', l => expect(goes(l)).toBe(false));
  it.each(['रेहान ने खुशी से गाया', 'आज हिम्मत से खेला', 'khushi se khela'])('and stays the word where the line says how it was done: %s', l => expect(asked(l)).toBeUndefined());
});
describe('a harmless line still goes without a question', () => {
  it.each(['रेहान ने हर बात ध्यान से सुनी', 'रेहान ने बिना रुके दस बार रस्सी कूदी', 'आज बहुत अच्छा खेला', 'रेहान को गीत के सारे बोल याद थे', 'রেহান আজ খুব ভালো খেলেছে', 'বল ধরতে শিখেছে', 'রেহান সুন্দর ছবি এঁকেছে', 'Rehan ne aaj bahut achha khela', 'Rehan dribbled the ball politely around the cones', 'Practised forehand and stretched well'])('%s', l => expect(asked(l)).toBeUndefined());
});
describe('nothing is lost without a word', () => {
  it('a line is either sent, or held with the word it is asked about', () => {
    const l = [note('Kept his balance'), note('Helped Zubin up'), note('Helped Mira')], sent = toParent(l, K, 'Rehan'), held = heldForParent(l, K, 'Rehan');
    expect(sent).toEqual([l[0]]); expect(held.map(h => h.note)).toEqual([l[1], l[2]]); expect(held[0].word).toBe('Zubin');
  });
  it('a safety line is neither: it has its own way', () => expect(heldForParent([note('Zubin bit him', 'injury')], K, 'Rehan')).toEqual([]));
});
describe('the proof: no word that excuses is a name the app knows', () => {
  it('Hindi and Bengali', () => {
    const known = new Set(ENGLISH_NAMES.flatMap(x => x.split(' '))), H = JSON.parse(readFileSync('tests/v66-names-heldout.json', 'utf8')) as { names: { hi: string }[] };
    H.names.forEach(n => known.add(n.hi)); expect([...HINDI.words, ...BENGALI.words].filter(w => known.has(w) && !calledToo(w) /* those count only where no person can stand */)).toEqual([]);
  });
});
/** "-ed" alone made any word a doing, so a child called so went to another parent (P445). Still let through, because a known word stands in them: Fareed (fare), Hameed (hame), Jared (jar). */
describe('a name that ends in -ed', () => {
  it.each(['Waleed', 'Rasheed', 'Saeed', 'Majed', 'Javed', 'Khaled', 'Zahed'])('%s is asked about, at the end of a clause too', n => { for (const l of [`Rehan played with ${n}`, `Rehan was faster than ${n}.`, `Rehan ran and ${n} fell`, `rehan sat near ${n.toLowerCase()}`]) expect(goes(l), l).toBe(false); });
  it.each(['Rehan balanced and smiled', 'Rehan stopped, then clapped', 'Rehan tried and finished', 'Rehan listened well and followed', 'Rehan jumped, landed and laughed', 'Rehan copied the steps'])('a doing stays one: %s', l => expect(goes(l)).toBe(true));
});
/** Written by somebody who had not seen the rules (P426); tuned on here, so no unseen result. */
describe('lines of tests/v66-names-heldout.json', () => {
  const H = JSON.parse(readFileSync('tests/v66-names-heldout.json', 'utf8')) as Record<'unlisted' | 'harmless', Record<string, string[]>> & { names: Record<'en' | 'hi', string>[] };
  const through = (lang: string, key: 'en' | 'hi', apart = false) => H.unlisted[lang].flatMap(f => H.names.map(n => f.replace(/\{N\}(?=\p{L})/gu, apart ? '{N} ' : '{N}').replace(/\{N\}/g, n[key]))).filter(l => goes(l));
  it.each([['en', 'en', false], ['hl', 'en', false], ['hi', 'hi', false], ['hi', 'hi', true]] as const)('%s: no child on no list gets through', (l, k, a) => expect(through(l, k, a)).toEqual([]), 60_000);
  it('the price in questions is known (caps accepted by P441, 29 Dec 2026: a word that is a name too is asked about, and a question costs less than a wrong child)', () => expect(Object.fromEntries(['en', 'hl', 'hi'].map(l => [l, H.harmless[l].filter(x => !goes(x)).length]))).toEqual({ en: 4, hl: 18, hi: 12 }));
});
