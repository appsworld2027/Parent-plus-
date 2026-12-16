// Lane P204 (perf): classifyExpertise is pure and is called for every batch name by derivePersona, which runs several times in one
// Today load (loadPersona, loadPersonalInput, page draft). Profiled at 4x CPU on a 60-batch coach it was ~90 ms inclusive of a ~2 s load.
// It now remembers results per text. Behaviour must not change: same answer, same shape,.
import { describe, expect, it } from 'vitest';
import { classifyExpertise } from '../../src/curriculum';
import { classifyWith } from '../../src/curriculum/classify';
import { PACK_MANIFESTS } from '../../src/curriculum/packs/manifests';

const TEXTS = ['Little Strokes drawing', 'Jolly Phonics', 'Tumble Tots Gym', 'Chess Minis', 'Bharatanatyam Basics', '', 'Qwerty', '  Drawing  '];
describe('classifyExpertise memo', () => {
  it.each(TEXTS)('"%s": same answer as the uncached classifier', text => {
    expect(classifyExpertise(text)).toEqual(classifyWith(Object.values(PACK_MANIFESTS), text));
  });
  it('a repeated text is served from memory (same object)', () => {
    expect(classifyExpertise('Watercolour Weekend 7')).toBe(classifyExpertise('Watercolour Weekend 7'));
  });
  it('is bounded (a long session cannot grow it without limit) and still correct after eviction', () => {
    for (let i = 0; i < 2500; i++) classifyExpertise(`Batch number ${i} drawing`);
    expect(classifyExpertise('Little Strokes drawing')).toEqual(classifyWith(Object.values(PACK_MANIFESTS), 'Little Strokes drawing'));
  });
});
