// V4P-W0-04, V4P-W0-05: requirement 1.02 and 1.03. Labelled set of batch names and profile text.
import { describe, expect, it } from 'vitest';
import { classifyExpertise } from '../../src/curriculum';

const cases: [string, string, string?][] = [
  ['Sketching juniors', 'drawing', 'sketching'],
  ['Little Strokes 4 PM', 'drawing'],
  ['Drawing Club', 'drawing'],
  ['Art for kids', 'drawing'],
  ['Watercolour weekend', 'drawing', 'watercolour'],
  ['Watercolor batch', 'drawing', 'watercolour'],
  ['Painting class', 'painting'], // V6: painting, craft, spoken English, singing … are courses of their own (06-CONTENT-LIBRARY section 9 rule 1)
  ['Colouring fun', 'drawing'],
  ['Doodle time', 'drawing'],
  ['Chitrakala batch', 'drawing'],
  ['Clay modelling', 'drawing', 'clay modelling'],
  ['Paper craft fun', 'craft', 'paper craft'],
  ['Calligraphy batch', 'calligraphy'],
  ['Singing juniors', 'singing'],
  ['Carnatic vocal beginners', 'singing', 'carnatic vocal'],
  ['Carnatic violin', 'music', 'carnatic music'],
  ['Hindi reading', 'hindi', 'hindi reading'],
  ['Pencil sketching', 'sketching'],
  ['Pencil shading advanced', 'drawing', 'shading'],
  ['Cartooning for beginners', 'drawing', 'cartooning'],
  ['Mandala art', 'drawing', 'mandala'],
  ['Jolly Phonics A', 'phonetics', 'jolly phonics'],
  ['Phonics batch', 'phonetics'],
  ['Phonetics juniors', 'phonetics'],
  ['Letter sounds', 'phonetics'],
  ['Reading readiness', 'phonetics'],
  ['English sounds and blends', 'phonetics', 'blending'],
  ['Spoken English kids', 'spoken_english'],
  ['ABC sounds', 'phonetics'],
  ['Pronunciation practice', 'phonetics', 'pronunciation'],
  ['Synthetic phonics', 'phonetics', 'synthetic phonics'],
  ['Tumble Tots Gym', 'gymnastics'],
  ['Gymnastics Beginners', 'gymnastics'],
  ['Artistic gymnastics', 'gymnastics', 'artistic gymnastics'],
  ['Rhythmic gymnastics girls', 'gymnastics', 'rhythmic gymnastics'],
  ['Tumbling and balance', 'gymnastics'],
  ['Kids gym', 'gymnastics'],
  ['Cartwheel club', 'gymnastics'],
  ['Acrobatics batch', 'gymnastics'],
  ['Flexibility and handstands', 'gymnastics'],
  ['Saturday batch', 'general'],
  ['Batch A', 'general'],
  ['', 'general'],
  ['   ', 'general'],
  ['Evening group 2', 'general'],
  ['Morning class', 'general'],
  ['Weekend special', 'general'],
  ['DRAWING', 'drawing'],
  ['  phonics  ', 'phonetics'],
];

describe('classifyExpertise on the labelled set', () => {
  it('has at least 40 labelled cases', () => { expect(cases.length).toBeGreaterThanOrEqual(40); });
  it.each(cases)('"%s" → %s', (text, code, specialisation) => {
    const r = classifyExpertise(text);
    expect(r.code).toBe(code);
    if (specialisation) expect(r.specialisation).toBe(specialisation);
  });
  it('does not match a keyword inside another word ("Gymkhana colony" is not gymnastics; "partition" is not art)', () => {
    expect(classifyExpertise('Gymkhana colony batch').code).toBe('general');
    expect(classifyExpertise('Partition batch').code).toBe('general');
  });
  it.each(['Martial arts', 'Language arts', 'Art of Living yoga', 'Brain gym'])('"%s" is not drawing or gymnastics (review defect 2)', text => {
    // Since the W5 wiring (lane L7) yoga is a subject of its own, so "Art of Living yoga" is yoga; the others stay general.
    expect(classifyExpertise(text).code).toBe(text.endsWith('yoga') ? 'yoga' : text === 'Martial arts' ? 'martial_arts' : 'general'); // W5 packs 2: martial arts is a subject
  });
  it('the stronger signal wins when two subjects appear', () => {
    expect(classifyExpertise('Phonics and drawing combo, phonics focus, letter sounds').code).toBe('phonetics');
  });
  it('is deterministic', () => {
    expect(classifyExpertise('Art and phonics')).toEqual(classifyExpertise('Art and phonics'));
  });
});
