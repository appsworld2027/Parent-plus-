// Hindi letters as English letters, and back (VL-C-07).
import { describe, expect, it, test } from 'vitest';
import { asEnglish, keepLetters } from '../../admin/voice-lab/review/letters';

describe('how a word reads in English letters', () => {
  test.each('कबीर kabeer|मीरा meera|बहुत bahut|अच्छा achchha|आज aaj|मैंने maine|यह yeh|नमस्ते namaste|लड़का ladka|समझना samajhna|बोलकर bolkar|कमरा kamra|अपना apna|मित्र mitra|दोस्त dost|गया gaya|खेला khela|है hai|हूँ hoon|नहीं nahin|में mein|और aur|क्लास klaas|बॉल bol|न na|ज़रा zara|फ़ोन fon|पढ़ाई padhai|ज्ञान gyaan|कृपा kripa|५ 5|१२ 12'.split('|').map(p => p.split(' ')))('%s is %s', (hindi, english) => { expect(asEnglish(hindi)).toBe(english); });
  it('stops, commas, spaces and English words stay as they are', () => { expect(asEnglish('Next class में, warm-up करेंगे। OK?')).toBe('Next class mein, warm-up karenge। OK?'); });
  it('no Hindi letter is left over', () => { expect(asEnglish([...Array(0x80).keys()].map(i => String.fromCodePoint(0x900 + i)).filter(c => /[\p{L}\p{M}\p{N}]/u.test(c)).join(' '))).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/); });
  it('letters written in one sign or in two read alike', () => { expect(asEnglish('लड़का'.normalize('NFD'))).toBe(asEnglish('लड़का'.normalize('NFC'))); });
});

const WHO = ['मीरा', 'कबीर', 'Zoya', 'आरव', 'विहान'], WHAT = ['ने आज बहुत अच्छा किया।', 'को warm up में मज़ा आया', 'की balance पहले से better है!', 'थोड़ा डर रहा था, फिर भी jump किया', 'ने cartwheel खुद से किया?', 'के हाथ सीधे नहीं थे', 'अगली class में beam पर जाएगा', 'was very focused आज', 'ने दोस्त की मदद की', '५ बार कूदा और हँसा'];
const FIFTY = WHO.flatMap(w => WHAT.map(t => `${w} ${t}`));
describe('there and back on 50 sentences', () => {
  it('are 50', () => { expect(new Set(FIFTY).size).toBe(50); });
  test.each(FIFTY)('%s', text => { const there = asEnglish(text); expect(there).not.toMatch(/[\u0900-\u0963\u0966-\u097F]/); expect(keepLetters(text, there)).toBe(text);
    const words = text.split(' '), turned = there.split(' '); expect(turned).toHaveLength(words.length); words.forEach((w, i) => { if (/^[ -~]+$/.test(w)) expect(turned[i]).toBe(w); }); });
});
describe('a correction typed while English letters are shown', () => {
  it('keeps the Hindi letters of every word that was not touched', () => { expect(keepLetters('मीरा ने अच्छा किया', 'meera ne achchha khela')).toBe('मीरा ने अच्छा khela'); });
  it('also when a word was added or taken out', () => { expect(keepLetters('मीरा ने अच्छा किया', 'meera ne bahut achchha kiya')).toBe('मीरा ने bahut अच्छा किया'); expect(keepLetters('मीरा ने अच्छा किया', 'meera achchha kiya')).toBe('मीरा अच्छा किया'); });
  it('what was typed in Hindi letters stays', () => { expect(keepLetters('मीरा ने', 'मीना ने')).toBe('मीना ने'); });
});
