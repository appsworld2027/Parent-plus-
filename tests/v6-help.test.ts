// V6.4 CHG-08, V6-R-64: Help answers from the library's own questions, by the prototype's rules, and says so when it has none.
import { describe, expect, it } from 'vitest';
import { GROUPS, helpFind } from '../src/v6/help/find';
import { shipped as appText } from '../src/library/index';

const asked = (words: string) => { const key = helpFind(words); return key && appText(`help.${key}` as never); };
describe('Help on "Your coaching page is ready"', () => {
  it('has four groups of three questions, each with an answer', () => {
    expect(GROUPS.map(g => [g.id, g.questions.length])).toEqual([['profile', 3], ['whatsapp', 3], ['qr', 3], ['setup', 3]]);
    for (const q of GROUPS.flatMap(g => g.questions)) { expect(appText(`help.${q}` as never)).toMatch(/\?$/); expect(appText(`help.${q}-answer` as never)).toMatch(/\.$/); }
  });
  it.each([
    ['What is my profile', 'What is my profile?'], ['how do I share my page', 'How can I use it?'], ['why do I need a page', 'Why do I need one?'], ['send me the link', 'How can I use it?'],
    ['whatsapp', 'What is the WhatsApp card?'], ['How do I use whats app', 'How do I use it?'], ['purpose of WhatsApp', 'What is it for?'],
    ['QR', 'What is the QR code?'], ['how to print qr', 'How do I use it?'], ['what is the QR for', 'What is it for?'], ['scan', 'What is the QR code?'],
    ['change my avatar', 'Can I change it later?'], ['new colors', 'Can I change it later?'], ['how do I edit my page', 'Can I change it later?'],
    ['how do I set up', 'How do I set up my personal profile?'], ['create a profile', 'How do I set up my personal profile?'],
    ['where do enquiries go', 'Where do enquiries from parents go?'], ['whatsapp inquiry', 'Where do enquiries from parents go?'],
  ])('%s', (words, question) => { expect(asked(words)).toBe(question); });
  it.each(['fees', '', 'when is my class', 'squirrel'])('has no answer for "%s"', words => { expect(helpFind(words)).toBeNull(); });
});
