// A reply or an invitation to somebody who is no family here yet names none of the academy's children (QA-DEF-13781, V6-R-26, A8). Fictional data.
import { describe, expect, it } from 'vitest';
import { namesForEnquiry } from '../src/v6/parent/enquiryNames';

const kids = ['Justin', 'Kabir', 'Mira S', 'Riya', { name: 'Zoya', left: true }].map(k => (typeof k === 'string' ? { name: k } : k)), from = (o: { child_name?: string; parent_first_name?: string | null; note?: string | null } = {}) => ({ child_name: 'Priya’s child', parent_first_name: 'Priya', note: 'Is there a trial class?', ...o });
const said = (text: string, row = from()) => { const f = namesForEnquiry(text, row, kids); return f.certain ? `refused ${f.word ?? ''}`.trim() : f.ask.length ? `asks ${f.ask.join()}` : 'goes'; };

describe('names in the words for an enquiry', () => {
  it('a child on the list is refused, one who has left too, and a look-alike is asked about', () => {
    expect(said('Hello Priya, Justin and Kabir love this class. Justin sings best.')).toBe('refused Justin'); expect(said('Hello Priya, Zoya began here too.')).toBe('refused Zoya'); expect(said('Hello Priya, ask Kabirs mother.')).toMatch(/^(refused|asks)/); expect(said('Hello Priya, यहाँ कबीर भी आता है।')).toMatch(/^(refused|asks)/);
  });
  it('the ordinary drafts go', () => { for (const text of ['Hello Priya, thank you for your interest in my Drawing classes. When is a good time to talk?', 'Hello, you are welcome to join me on Parent Plus, where families in my Drawing classes hear from me: https://x.test/parent']) expect(said(text)).toBe('goes'); });
  it('the parent and the child of the enquiry may be named, also when a child on the list has the same name', () => {
    expect(said('Hello Riya, see you on Monday.', from({ parent_first_name: 'Riya', child_name: 'Riya’s child' }))).toBe('goes'); expect(said('Hello Priya, Kabir can come on Monday.', from({ child_name: 'Kabir' }))).toBe('goes');
    expect(said('Hello Priya, Kabir can come with Justin.', from({ child_name: 'Kabir' }))).toBe('refused Justin');
  });
  it('a name the parent wrote in the message may be their own child or somebody else’s: asked, never let through in silence and never refused outright', () => {
    const row = from({ note: 'Is there a place for my daughter Riya? She is 6.' }); expect(said('Hello Priya, Riya can come on Monday.', row)).toBe('asks Riya'); expect(said('Hello Priya, “Riya”, of course.', row)).toBe('asks Riya'); expect(said('Hello Priya, Riya can come with Kabir.', row)).toBe('refused Kabir');
  });
  it('an enquiry from the earlier form, without a parent’s name', () => { expect(said('Hello, Kabir loves it.', from({ parent_first_name: null, child_name: '', note: null }))).toBe('refused Kabir'); });
});
